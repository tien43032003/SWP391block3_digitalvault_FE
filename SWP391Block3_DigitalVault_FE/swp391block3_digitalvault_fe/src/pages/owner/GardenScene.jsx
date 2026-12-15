const FLOWERS = [[70, 335, '#fff'], [96, 345, '#ffd84a'], [318, 338, '#f48fb1'], [344, 348, '#fff'], [52, 350, '#f48fb1'], [290, 351, '#ffd84a']]

// Nền buổi sáng phía sau cây: mặt trời, mây, đồi, hoa và một con bướm (chỉ trang trí)
export default function GardenScene() {
  return (
    <g aria-hidden="true">
      <circle className="lv-sun-halo" cx="318" cy="76" r="54" fill="#fff6c8" opacity=".45" />
      <circle cx="318" cy="76" r="28" fill="#ffd75e" />
      <g fill="#fff" opacity=".92">
        <path className="lv-cloud" d="M20 80q10-20 30-12q10-18 30-4q22-2 18 16z" />
        <path className="lv-cloud lv-cloud-far" d="M0 130q8-13 20-8q8-12 20-2q15 0 12 10z" />
      </g>
      <path d="M-600 270q320-80 640-30t430-30t530 20v200h-1600z" fill="#a9d79a" />
      <path d="M-600 300q350-60 700-15t500-10t400 0v200h-1600z" fill="#7cbf62" />
      <path d="M-600 325q600-25 1000-4t600 0v100h-1600z" fill="#59a043" />
      {FLOWERS.map(([x, y, color]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          <path d="M0 0v10" stroke="#2f6b2a" strokeWidth="1.5" />
          <circle r="4" fill={color} />
          <circle r="1.5" fill="#c9861a" />
        </g>
      ))}
      <g className="lv-butterfly" fill="#f59f3a">
        <ellipse className="lv-wing" cx="-4" rx="4" ry="6" />
        <ellipse className="lv-wing" cx="4" rx="4" ry="6" />
      </g>
    </g>
  )
}
