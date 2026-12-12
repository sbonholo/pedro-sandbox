# shared SVG pieces
def ant(id_, body="#3a1d10", hi="#7a3a1c", queen=False):
    g = 1.35 if queen else 1.0
    legs = ""
    # 3 legs per side: from thorax, knee, foot
    L = [((0,-6),(-38,-30),(-58,-8)), ((0,2),(-44,6),(-66,34)), ((4,10),(-34,40),(-40,74))]
    for (a,b,c) in L:
        for s in (1,-1):
            pts = f"{a[0]},{a[1]} {b[0]*s},{b[1]} {c[0]*s},{c[1]}"
            legs += f'<polyline points="{pts}" fill="none" stroke="{body}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'
    wings = ""
    crown = ""
    if queen:
        crown = ('<path d="M-22,-92 L-26,-118 L-12,-104 L0,-124 L12,-104 L26,-118 L22,-92 Z" fill="#ffcf3a" stroke="#a86b00" stroke-width="3" stroke-linejoin="round"/>'
                 '<circle cx="0" cy="-112" r="4" fill="#e8384f"/>')
    return f'''<symbol id="{id_}" viewBox="-130 -140 260 300" overflow="visible">
  <defs>
    <radialGradient id="{id_}g" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="{hi}"/><stop offset="1" stop-color="{body}"/></radialGradient>
  </defs>
  {legs}
  <!-- antennae -->
  <polyline points="-10,-82 -30,-112 -60,-118" fill="none" stroke="{body}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <polyline points="10,-82 30,-112 60,-118" fill="none" stroke="{body}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <!-- gaster -->
  <ellipse cx="0" cy="{70*g}" rx="{36*g}" ry="{50*g}" fill="url(#{id_}g)"/>
  <path d="M{-30*g},{62*g} Q0,{74*g} {30*g},{62*g} M{-32*g},{82*g} Q0,{94*g} {32*g},{82*g}" stroke="{hi}" stroke-width="3" fill="none" opacity=".55"/>
  <!-- petiole + thorax -->
  <ellipse cx="0" cy="20" rx="10" ry="12" fill="url(#{id_}g)"/>
  <ellipse cx="0" cy="-12" rx="22" ry="30" fill="url(#{id_}g)"/>
  <!-- head -->
  <ellipse cx="0" cy="-66" rx="30" ry="28" fill="url(#{id_}g)"/>
  <path d="M-14,-44 Q-24,-28 -6,-30 M14,-44 Q24,-28 6,-30" stroke="{body}" stroke-width="7" fill="none" stroke-linecap="round"/>
  <ellipse cx="-14" cy="-72" rx="6" ry="8" fill="#111"/><ellipse cx="14" cy="-72" rx="6" ry="8" fill="#111"/>
  <circle cx="-12" cy="-75" r="2.2" fill="#fff"/><circle cx="16" cy="-75" r="2.2" fill="#fff"/>
  {crown}
</symbol>'''
