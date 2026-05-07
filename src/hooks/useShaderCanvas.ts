import { useEffect, useRef, useCallback } from 'react'

const VERT_SRC = `
  attribute vec2 a_pos;
  void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const s = gl.createShader(type)
  if (!s) return null
  gl.shaderSource(s, src)
  gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.error('Shader compile error:', gl.getShaderInfoLog(s))
    gl.deleteShader(s)
    return null
  }
  return s
}

function buildProgram(gl: WebGLRenderingContext, fragSrc: string): WebGLProgram | null {
  const vert = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC)
  const frag = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc)
  if (!vert || !frag) return null
  const prog = gl.createProgram()
  if (!prog) return null
  gl.attachShader(prog, vert)
  gl.attachShader(prog, frag)
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.error('Program link error:', gl.getProgramInfoLog(prog))
    return null
  }
  return prog
}

interface ClickState {
  x: number
  y: number
  time: number
  strength: number
}

export function useShaderCanvas(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  fragSrc: string,
  shaderIndex: number
) {
  const glRef = useRef<WebGLRenderingContext | null>(null)
  const progRef = useRef<WebGLProgram | null>(null)
  const bufRef = useRef<WebGLBuffer | null>(null)
  const mouseRef = useRef({ x: 0.5, y: 0.5 })
  const targetRef = useRef({ x: 0.5, y: 0.5 })
  const clickRef = useRef<ClickState>({ x: 0.5, y: 0.5, time: -99, strength: 0 })
  const startRef = useRef(0)
  const rafRef = useRef<number>(0)
  const lastFrameRef = useRef(0)

  // Initialize WebGL
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance'
    })
    if (!gl) return

    glRef.current = gl

    // Quad buffer
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]), gl.STATIC_DRAW)
    bufRef.current = buf

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [canvasRef])

  // Rebuild program when shader changes
  useEffect(() => {
    const gl = glRef.current
    if (!gl) return

    // Clean up old program
    if (progRef.current) {
      gl.deleteProgram(progRef.current)
    }

    const prog = buildProgram(gl, fragSrc)
    progRef.current = prog
  }, [fragSrc])

  // Resize handling
  const resize = useCallback(() => {
    const canvas = canvasRef.current
    const gl = glRef.current
    if (!canvas || !gl) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = Math.floor(canvas.clientWidth * dpr)
    const h = Math.floor(canvas.clientHeight * dpr)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
      gl.viewport(0, 0, w, h)
    }
  }, [canvasRef])

  // Animation loop
  useEffect(() => {
    const gl = glRef.current
    if (!gl) return

    startRef.current = performance.now()

    const frame = (now: number) => {
      rafRef.current = requestAnimationFrame(frame)
      if (document.hidden) return
      if (now - lastFrameRef.current < 14) return
      lastFrameRef.current = now

      resize()

      // Smooth mouse
      const mouse = mouseRef.current
      const target = targetRef.current
      mouse.x += (target.x - mouse.x) * 0.07
      mouse.y += (target.y - mouse.y) * 0.07

      const prog = progRef.current
      if (!prog) return

      const canvas = canvasRef.current
      if (!canvas) return

      gl.useProgram(prog)
      const pos = gl.getAttribLocation(prog, 'a_pos')
      gl.bindBuffer(gl.ARRAY_BUFFER, bufRef.current)
      gl.enableVertexAttribArray(pos)
      gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0)

      const elapsed = (performance.now() - startRef.current) / 1000
      const click = clickRef.current
      const clickAge = Math.max(0, elapsed - click.time)
      const clickStr = Math.max(0, 1 - clickAge / 2.2) * click.strength

      const setU1f = (name: string, v: number) => {
        const loc = gl.getUniformLocation(prog, name)
        if (loc !== null) gl.uniform1f(loc, v)
      }
      const setU2f = (name: string, a: number, b: number) => {
        const loc = gl.getUniformLocation(prog, name)
        if (loc !== null) gl.uniform2f(loc, a, b)
      }
      const setU4f = (name: string, a: number, b: number, c: number, d: number) => {
        const loc = gl.getUniformLocation(prog, name)
        if (loc !== null) gl.uniform4f(loc, a, b, c, d)
      }

      setU2f('u_res', canvas.width, canvas.height)
      setU2f('u_mouse', mouse.x, mouse.y)
      setU1f('u_time', elapsed)
      setU4f('u_click', click.x, click.y, clickAge, clickStr)
      setU1f('u_seed', shaderIndex * 1.37)

      gl.clearColor(0, 0, 0, 1)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.TRIANGLES, 0, 6)
    }

    rafRef.current = requestAnimationFrame(frame)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [canvasRef, resize, shaderIndex])

  // Mouse/touch handlers
  const handlePointerMove = useCallback((e: PointerEvent | TouchEvent) => {
    const t = 'touches' in e ? e.touches[0] : e
    targetRef.current.x = t.clientX / window.innerWidth
    targetRef.current.y = 1 - t.clientY / window.innerHeight
  }, [])

  const handleClick = useCallback((e: PointerEvent) => {
    const elapsed = (performance.now() - startRef.current) / 1000
    targetRef.current.x = e.clientX / window.innerWidth
    targetRef.current.y = 1 - e.clientY / window.innerHeight
    clickRef.current = {
      x: targetRef.current.x,
      y: targetRef.current.y,
      time: elapsed,
      strength: 1
    }
  }, [])

  useEffect(() => {
    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    window.addEventListener('touchmove', handlePointerMove as EventListener, { passive: true })

    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('touchmove', handlePointerMove as EventListener)
    }
  }, [handlePointerMove])

  return { handleClick }
}
