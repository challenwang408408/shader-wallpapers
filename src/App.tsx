import { useState, useRef, useCallback, useEffect } from 'react'
import { SHADERS } from './shaders/definitions'
import { useShaderCanvas } from './hooks/useShaderCanvas'
import { ShaderThumb } from './components/ShaderThumb'

function App() {
  const [current, setCurrent] = useState(0)
  const [fading, setFading] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const { handleClick } = useShaderCanvas(
    canvasRef,
    SHADERS[current].frag,
    current
  )

  const switchShader = useCallback((idx: number) => {
    if (idx === current || fading) return
    setFading(true)
    setTimeout(() => {
      setCurrent(idx)
      setTimeout(() => setFading(false), 50)
    }, 280)
  }, [current, fading])

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        switchShader((current + 1) % SHADERS.length)
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        switchShader((current + SHADERS.length - 1) % SHADERS.length)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [current, switchShader])

  // Canvas click (don't trigger on selector)
  const handleCanvasClick = useCallback((e: React.PointerEvent) => {
    const target = e.target as HTMLElement
    if (target.closest('#selector')) return
    handleClick(e.nativeEvent as PointerEvent)
  }, [handleClick])

  return (
    <div className="relative w-full h-full">
      {/* Main WebGL Canvas */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 w-full h-full block"
        onPointerDown={handleCanvasClick}
      />

      {/* Fade transition overlay */}
      <div
        className={`
          fixed inset-0 bg-[#0a0a0c] pointer-events-none z-5
          transition-opacity duration-350 ease-out
          ${fading ? 'opacity-100' : 'opacity-0'}
        `}
      />

      {/* UI Overlay */}
      <div className="fixed inset-0 pointer-events-none z-10">
        {/* Top bar */}
        <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-7 py-5">
          <div className="flex flex-col gap-0.5">
            <div className="text-[13px] font-semibold tracking-wider uppercase text-[#f0ede8] opacity-90 transition-opacity duration-400">
              {SHADERS[current].name}
            </div>
            <div className="text-[11px] text-[rgba(240,237,232,0.45)] tracking-wide">
              {SHADERS[current].desc}
            </div>
          </div>
          <div className="text-[11px] text-[rgba(240,237,232,0.45)] tracking-wide text-right">
            ← → arrow keys to switch
          </div>
        </div>

        {/* Bottom selector */}
        <div
          id="selector"
          className="
            absolute bottom-8 left-1/2 -translate-x-1/2
            flex gap-2.5 items-center
            pointer-events-auto
            bg-[rgba(10,10,12,0.55)]
            backdrop-blur-[16px] backdrop-saturate-[140%]
            border border-[rgba(240,237,232,0.1)]
            rounded-full
            px-2.5 py-2
          "
        >
          {SHADERS.map((shader, i) => (
            <ShaderThumb
              key={i}
              fragSrc={shader.frag}
              index={i}
              active={i === current}
              onClick={() => switchShader(i)}
              title={shader.name}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

export default App
