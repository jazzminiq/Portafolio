import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { passage, ramp, type Frame } from "./motion";
import { labelInk, limaStops, routeInk, routePaper } from "./lima-map";

// The timeline shares the paper's UVs so it follows every fold.
function routeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 800;
  canvas.height = 450;
  const ctx = canvas.getContext("2d")!;
  const texture = new T.CanvasTexture(canvas);

  function draw(progress: number) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = ctx.lineJoin = "round";
    limaStops.slice(1).forEach((stop, index) => {
      const from = limaStops[index];
      const amount = ramp(0.23 + index * 0.17, 0.40 + index * 0.17, progress);
      if (amount === 0) return;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(from.x + (stop.x - from.x) * amount, from.y + (stop.y - from.y) * amount);
      ctx.strokeStyle = routePaper;
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.strokeStyle = routeInk;
      ctx.lineWidth = 4;
      ctx.stroke();
    });

    ctx.textAlign = "center";
    limaStops.forEach((stop, index) => {
      const amount = ramp(0.17 + index * 0.17, 0.23 + index * 0.17, progress);
      if (amount === 0) return;
      ctx.save();
      ctx.globalAlpha = amount;
      ctx.translate(stop.x, stop.y);
      ctx.font = "italic bold 23px Georgia, serif";
      ctx.lineWidth = 5;
      ctx.strokeStyle = routePaper;
      ctx.strokeText(stop.name, 0, 32);
      ctx.fillStyle = labelInk;
      ctx.fillText(stop.name, 0, 32);
      ctx.restore();
    });
    ctx.globalAlpha = 1;
    texture.needsUpdate = true;
  }

  return { texture, draw };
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
uniform float fold;
varying vec2 coord;
varying float ridge;
void main(){
  vec3 ink=texture2D(printMap,coord).rgb;
  vec4 seal=texture2D(label,coord);
  vec2 edge=min(coord,1.-coord)*vec2(1.7778,1.);
  float light=.94+fold*.19*sign(dFdx(ridge))+.08*ridge-.24*fold;
  float seam=1.-smoothstep(0.,.024,.5-abs(ridge));
  if(min(edge.x,edge.y)<.016) ink=vec3(.99,.879,.694);
  ink=mix(ink,seal.rgb,seal.a);
  gl_FragColor=vec4(ink*(light-seam*.12),1.);
}`;

type BuildingPart = {
  size: [number, number, number];
  offset: [number, number, number];
  color: string;
};

function InkedBuildingPart({ size, offset, color }: BuildingPart) {
  const edges = useMemo(() => {
    const box = new T.BoxGeometry(...size);
    const outline = new T.EdgesGeometry(box);
    box.dispose();
    return outline;
  }, [size]);
  useEffect(() => () => edges.dispose(), [edges]);

  return (
    <mesh position={offset}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={1} />
      <lineSegments geometry={edges}>
        <lineBasicMaterial color="#583821" transparent opacity={0.7} />
      </lineSegments>
    </mesh>
  );
}

const secureSoftTower: BuildingPart[] = [
  { size: [36, 26, 3], offset: [0, 0, 1.5], color: "#cfb38b" },
  { size: [24, 19, 60], offset: [-6, 0, 31], color: "#93a098" },
  { size: [4, 22, 76], offset: [8, 0, 39], color: "#d9bd91" },
  { size: [3, 25, 80], offset: [5, 0, 41], color: "#e6cea5" },
  ...Array.from({ length: 11 }, (_, floor): BuildingPart => ({
    size: [24, 0.8, 0.65],
    offset: [-6, -9.8, 6 + floor * 4.95],
    color: "#cdc2a0",
  })),
  ...Array.from({ length: 6 }, (_, rib): BuildingPart => {
    const height = 74 - rib * 4.5;
    return {
      size: [2, 22, height],
      offset: [10 + rib * 2, 0, 1 + height / 2],
      color: rib % 2 === 0 ? "#ecdabc" : "#b3aa91",
    };
  }),
];

const buildings: BuildingPart[][] = [
  [
    { size: [43, 29, 20], offset: [0, 0, 10], color: "#c39862" },
    { size: [42, 15, 5], offset: [0, 4, 23], color: "#e6bc81" },
    { size: [12, 12, 13], offset: [-12, -3, 26], color: "#ac784d" },
  ],
  secureSoftTower,
  [
    { size: [43, 30, 21], offset: [0, 0, 10.5], color: "#c69a65" },
    { size: [32, 25, 12], offset: [0, 2, 26], color: "#e5bf88" },
    { size: [13, 15, 13], offset: [0, 3, 37], color: "#ac6d4c" },
  ],
];

export function Atlas({ frame, map }: { frame: Frame; map: T.Texture }) {
  const route = useMemo(routeTexture, []);
  const previousProgress = useRef(-1);
  const uniforms = useMemo(
    () => ({
      fold: { value: 1 },
      printMap: { value: map },
      label: { value: route.texture },
    }),
    [map, route],
  );
  useEffect(() => () => uniforms.label.value.dispose(), [uniforms]);
  const markers = useRef<T.Group>(null!);
  const paper = useRef<T.Mesh<T.PlaneGeometry, T.ShaderMaterial>>(null!);
  useFrame(({ camera, size }) => {
    const sheet = paper.current;
    const f = passage(frame.position - 2);
    sheet.visible = f > 0 && f < 1;
    if (!sheet.visible) return;
    const a = ramp(0, 0.43, f);
    const push = ramp(0.61, 0.975, f);
    const ratio = size.width / size.height;
    const start = Math.max(526, 760 / ratio);
    const finish = Math.min(212, 347 / ratio);
    const fold = 1 - 0.91 * a;
    sheet.material.uniforms.fold.value = fold;
    const theta = fold * 1.27;
    markers.current.children.forEach((building, index) => {
      const { x, y } = limaStops[index];
      const u = x / 800;
      const v = 1 - y / 450;
      const ridge = Math.abs((u * 2) % 1 - 0.5) * 2 - 0.5;
      const lift = ramp(0.17 + index * 0.17, 0.29 + index * 0.17, f);
      building.visible = lift > 0;
      building.position.set(
        (u - 0.5) * 640 * Math.cos(theta),
        (v - 0.5) * 360,
        ridge * 160 * Math.sin(theta) + v * (1 - v) * 10 + 1,
      );
      building.scale.z = lift * (1 + 0.22 * Math.sin(Math.PI * lift));
    });
    if (f !== previousProgress.current) {
      route.draw(f);
      previousProgress.current = f;
    }
    sheet.rotation.set(
      -0.37 * (1 - push),
      (0.38 * (1 - a) + 0.16 * a) * (1 - push),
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
      <ambientLight intensity={1.1} />
      <directionalLight position={[-250, 350, 550]} intensity={1.5} />
      <group ref={markers}>
        {buildings.map((parts, index) => (
          <group key={limaStops[index].name} visible={false}>
            {parts.map((part) => (
              <InkedBuildingPart key={part.offset.join(",")} {...part} />
            ))}
          </group>
        ))}
      </group>
    </mesh>
  );
}
