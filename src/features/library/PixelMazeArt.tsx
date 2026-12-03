type PixelMazeArtProps = {
  className?: string;
  labeled?: boolean;
};

export function PixelMazeArt({ className, labeled = false }: PixelMazeArtProps) {
  return (
    <svg
      aria-hidden={labeled ? undefined : true}
      aria-label={labeled ? 'An original pixel creature moving through a maze' : undefined}
      className={className}
      role={labeled ? 'img' : undefined}
      viewBox="0 0 168 112"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M9 8h34v10h21v17h-9v12h-15v-9H19v21h20v12h21v-9h16v21H51v12H9V78h10V58H9V30h12V18H9zm150 0h-26v12h-17v10h17v12h16v21h-16v12h-9v13h35V64h-11V41h11z"
        fill="none"
        stroke="#151515"
        strokeWidth="5"
        strokeLinejoin="miter"
        shapeRendering="crispEdges"
      />
      <g fill="#b88af2" shapeRendering="crispEdges">
        <rect x="27" y="26" width="6" height="6" />
        <rect x="39" y="26" width="6" height="6" />
        <rect x="51" y="26" width="6" height="6" />
        <rect x="132" y="82" width="6" height="6" />
      </g>
      <g fill="#ffda3e" stroke="#151515" strokeWidth="4" strokeLinejoin="miter" shapeRendering="crispEdges">
        <path d="M78 30h12v-7h25v8h11v10h8v24h-9v10h-28v-7H83V57h-7V39h7z" />
      </g>
      <path d="M104 43h29v16h-29z" fill="#f8f2e7" shapeRendering="crispEdges" />
      <rect x="91" y="36" width="6" height="6" fill="#151515" shapeRendering="crispEdges" />
      <g fill="#151515" shapeRendering="crispEdges">
        <rect x="70" y="49" width="6" height="6" />
        <rect x="59" y="49" width="6" height="6" />
      </g>
    </svg>
  );
}
