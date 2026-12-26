import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { passage, ramp, type Frame } from "./motion";

// Ink on a separate transparent layer, registered to the unfolded sheet.
// All lettering is printed into the same UV space as the map.
function cartouche() {
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = 900;
  const ctx = canvas.getContext("2d")!;
  ctx.translate(942, 386);
  ctx.fillStyle = "#ffecc9";
  ctx.fillRect(-234, -109, 468, 84);
  ctx.strokeStyle = "#714324";
  ctx.lineWidth = 3;
  ctx.strokeRect(-234, -109, 468, 84);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-226, -101, 452, 68);
  ctx.textAlign = "center";
  ctx.fillStyle = "#321b10";
  ctx.font = 'italic 46px "EB Garamond",Georgia,serif';
  ctx.fillText("Carrer de Santa Anna", 0, -52);
  ctx.fillStyle = "#ffefce";
  ctx.strokeStyle = "#8d1c19";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#8d1c19";
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  return new T.CanvasTexture(canvas);
}
const atlasVertex = `
uniform float fold;
varying vec2 coord;
varying float ridge;
void main(){
  coord=uv;
  // Four equal panels hinged in alternate directions. Width projected
  // on the table decreases by the cosine of the opening angle.
  float g=abs(fract(uv.x*2.)-.5)*2.-.5;
  float theta=fold*1.27;
  ridge=g;
  vec3 p=vec3((uv.x-.5)*640.*cos(theta), (uv.y-.5)*360.,
    g*160.*sin(theta)+uv.y*(1.-uv.y)*10.);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const atlasFragment = `
uniform sampler2D printMap,label;
uniform float fold, reveal;
varying vec2 coord;
varying float ridge;
void main(){
  vec3 ink=texture2D(printMap,coord).rgb;
  vec4 seal=texture2D(label,coord);
  vec2 edge=min(coord,1.-coord)*vec2(1.7778,1.);
  float light=.94+fold*.19*sign(dFdx(ridge))+.08*ridge-.24*fold;
  float seam=1.-smoothstep(0.,.024,.5-abs(ridge));
  if(min(edge.x,edge.y)<.016) ink=vec3(.99,.879,.694);
  ink=mix(ink,seal.rgb,seal.a*reveal);
  gl_FragColor=vec4(ink*(light-seam*.12),1.);
}`;

export function Atlas({ frame, map }: { frame: Frame; map: T.Texture }) {
  const uniforms = useMemo(
    () => ({
      fold: { value: 1 },
      reveal: { value: 0 },
      printMap: { value: map },
      label: { value: cartouche() },
    }),
    [map],
  );
  useEffect(() => () => uniforms.label.value.dispose(), [uniforms]);
  const paper = useRef<T.Mesh<T.PlaneGeometry, T.ShaderMaterial>>(null!);
  useFrame(({ camera, size }) => {
    const sheet = paper.current;
    const f = passage(frame.position - 2);
    sheet.visible = f > 0 && f < 1;
    if (!sheet.visible) return;
    const a = ramp(0, 0.43, f);
    const push = ramp(0.44, 0.975, f);
    const ratio = size.width / size.height;
    const start = Math.max(526, 760 / ratio);
    const finish = Math.min(212, 347 / ratio);
    sheet.material.uniforms.fold.value = 1 - 0.91 * a;
    sheet.material.uniforms.reveal.value = ramp(0.27, 0.52, f);
    sheet.rotation.set(
      -0.28 * (1 - push),
      0.38 * (1 - a),
      0.145 * a - 0.15 * (1 - a) - 0.11 * push,
    );
    camera.position.set(
      -152 * (1 - a) + 53 * push,
      -56 * (1 - a) + 24 * push,
      start * Math.pow(finish / start, push),
    );
  });
  return (
    <mesh ref={paper} visible={false} frustumCulled={false}>
      <planeGeometry args={[1, 1, 4, 10]} />
      <shaderMaterial
        vertexShader={atlasVertex}
        fragmentShader={atlasFragment}
        uniforms={uniforms}
        side={T.DoubleSide}
      />
    </mesh>
  );
}
