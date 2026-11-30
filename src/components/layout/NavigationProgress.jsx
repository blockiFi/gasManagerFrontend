/* eslint-disable react/prop-types -- internal shell UI */
export default function NavigationProgress({ busy }) {
  return (
    <div
      className={`pointer-events-none fixed left-0 right-0 top-0 z-[100] h-0.5 overflow-hidden bg-transparent transition-opacity duration-300 ${
        busy ? "opacity-100" : "opacity-0"
      }`}
      role="progressbar"
      aria-label="Page loading"
      aria-busy={busy}
      aria-hidden={busy ? undefined : true}
      aria-valuetext={busy ? "Loading" : undefined}
    >
      {busy ? (
        <div className="h-full w-[38%] animate-nav-progress bg-brand" />
      ) : null}
    </div>
  )
}
