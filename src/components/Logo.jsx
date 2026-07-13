/*
 * LongevAi logo — brand mark (glass heart + sphere).
 * Source asset: /public/logo-mark.png (square, white background).
 *
 * <LogoMark> renders the mark inside a rounded tile. Because the PNG has a
 * white background, the tile is white by default (`onDark`/light surfaces
 * both look clean). Use `bare` to drop the tile when the surface is already
 * white. Pair it with the "LongevAi" wordmark (font-display) in chrome.
 */

export function LogoMark({ size = 36, radius = 'rounded-2xl', className = '', bare = false }) {
    const img = (
        <img
            src="/logo-mark.png"
            alt="LongevAi"
            className="w-full h-full object-contain"
            draggable={false}
        />
    )
    if (bare) {
        return (
            <span className={`inline-flex ${className}`} style={{ width: size, height: size }}>
                {img}
            </span>
        )
    }
    return (
        <span
            className={`inline-flex items-center justify-center ${radius} bg-white shadow-glass-sm overflow-hidden flex-shrink-0 ${className}`}
            style={{ width: size, height: size }}
        >
            {img}
        </span>
    )
}

/* Full stacked lockup (heart + wordmark). For hero areas with vertical room. */
export function LogoLockup({ className = '', width = 180 }) {
    return (
        <img
            src="/logo-full.png"
            alt="LongevAi"
            className={`object-contain ${className}`}
            style={{ width }}
            draggable={false}
        />
    )
}
