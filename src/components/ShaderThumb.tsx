import { useEffect, useRef } from 'react'

const VERT_SRC = `
  attribute vec2 a_pos;
  void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`

interface ThumbProps {
  fragSrc: string
  index: number
  active: boolean
  onClick: () => void
  title: string
}

export function ShaderThumb({ fragSrc, index, active, onClick, title }: ThumbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const glRef = useRef<WebGLRenderingContext | null>(null)
  const progRef = useRef<WebGLProgram | null>(null)
  const bufRef = useRef<WebGLBuffer | null>(null)
  const rafRef = useRef<number>(0)
  const startRef = useRef(0)
  const frameCountRef = useRef(0)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    canvas.width = 72
    canvas.height = 72

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      powerPreference: 'low-power'
    })
    if (!gl) return

    glRef.current = gl

    // Compile shader
    const vertShader = gl.createShader(gl.VERTEX_SHADER)!
    gl.shaderSource(vertShader, VERT_SRC)
    gl.compileShader(vertShader)

    const fragShader = gl.createShader(gl.FRAGMENT_SHADER)!
    gl.shaderSource(fragShader, fragSrc)
    gl.compileShader(fragShader)

    if (!gl.getShaderParameter(fragShader, gl.COMPILE_STATUS)) {
      console.error('Thumb shader error:', gl.getShaderInfoLog(fragShader))
      return
    }

    const prog = gl.createProgram()!
    gl.attachShader(prog, vertShader)
    gl.attachShader(prog, fragShader)
    gl.linkProgram(prog)

    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error('Thumb link error:', gl.getProgramInfoLog(prog))
      return
    }

    progRef.current = prog

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]), gl.STATIC_DRAW)
    bufRef.current = buf

    // Render loop (low frequency)
    startRef.current = performance.now()
    const render = () => {
      rafRef.current = requestAnimationFrame(render)
      frameCountRef.current++
      if (frameCountRef.current % 3 !== 0) return // Throttle to ~20fps

      const g = glRef.current
      const p = progRef.current
      if (!g || !p) return

      g.viewport(0, 0, 72, 72)
      g.useProgram(p)

      const pos = g.getAttribLocation(p, 'a_pos')
      g.bindBuffer(g.ARRAY_BUFFER, bufRef.current)
      g.enableVertexAttribArray(pos)
      g.vertexAttribPointer(pos, 2, g.FLOAT, false, 0, 0)

      const t = (performance.now() - startRef.current) / 1000

      const setU = (name: string, ...args: number[]) => {
        const loc = g.getUniformLocation(p, name)
        if (loc === null) return
        if (args.length === 1) g.uniform1f(loc, args[0])
        else if (args.length === 2) g.uniform2f(loc, args[0], args[1])
        else if (args.length === 4) g.uniform4f(loc, args[0], args[1], args[2], args[3])
      }

      setU('u_res', 72, 72)
      setU('u_mouse', 0.5, 0.6)
      setU('u_time', t * 0.4 + index * 7.3)
      setU('u_click', 0.5, 0.5, 10.0, 0.0)
      setU('u_seed', index * 1.37)

      g.clearColor(0, 0, 0, 1)
      g.clear(g.COLOR_BUFFER_BIT)
      g.drawArrays(g.TRIANGLES, 0, 6)
    }

    rafRef.current = requestAnimationFrame(render)

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [fragSrc, index])

  return (
    <div
      className={`
        w-9 h-9 rounded-full border-[1.5px] cursor-pointer relative
        transition-all duration-150 ease-out overflow-hidden flex-shrink-0
        ${active
          ? 'border-amber-600 shadow-[0_0_0_2px_rgba(217,119,6,0.35),0_4px_16px_rgba(0,0,0,0.4)] scale-108'
          : 'border-white/15 hover:scale-112 hover:border-white/40'
        }
      `}
      onClick={onClick}
      title={title}
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full rounded-full"
      />
    </div>
  )
}
