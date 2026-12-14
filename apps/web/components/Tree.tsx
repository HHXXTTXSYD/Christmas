"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrthographicCamera } from "@react-three/drei";
import { useMemo, useRef, useEffect } from "react";
import * as T from "three";
export type Props = {
  images: string[];
  onPhoto: (i: number) => void;
  snow: boolean;
  motion: boolean;
  fail: () => void;
};
function makeTree(ice: boolean) {
  let seed = 46;
  const rand = () => (seed = (16807 * seed) % 2147483647) / 2147483647;
  const tree = new T.Group(),
    obj = new T.Object3D();
  const balls = new T.InstancedMesh(
    new T.SphereGeometry(1, 18, 12),
    new T.MeshStandardMaterial({ metalness: 0.42, roughness: 0.23 }),
    116,
  );
  tree.add(balls);
  const pos: number[] = [],
    colors: number[] = [],
    lights: number[] = [],
    spark: number[] = [];
  const tau = Math.PI * 2;
  for (let i = 0; i < 1300; i++) {
    const h = rand(),
      a = i * 2.4,
      r = (0.15 + 2.14 * h) * (0.68 + 0.32 * rand()),
      y = 2.62 - h * 4.72;
    const c = new T.Color(ice ? 0x6596aa : 0x318061).multiplyScalar(
      0.08 + rand() * 0.86,
    );
    for (let j = 0; j < 35; j++) {
      const d = rand(),
        b = a + (rand() - 0.5) * 0.22 * d,
        x = r * (0.54 + 0.52 * d);
      pos.push(Math.cos(b) * x, y - 0.38 * d + rand() * 0.18, Math.sin(b) * x);
      colors.push(c.r * d, c.g * d, c.b * d);
      if (rand() < 0.013) spark.push(...pos.slice(-3));
    }
  }
  for (let i = 0; i < 116; i++) {
    const h = 0.08 + 0.92 * Math.sqrt((i + 0.5) / 116),
      a = i * 2.4,
      r = 0.12 + 2.12 * h;
    obj.position.set(Math.sin(a) * r, 2.36 - 4.73 * h, Math.cos(a) * r);
    obj.scale.setScalar(0.053 + rand() * 0.097);
    obj.updateMatrix();
    balls.setMatrixAt(i, obj.matrix);
    balls.setColorAt(
      i,
      new T.Color(
        i % 3 === 0
          ? ice
            ? 0x669dee
            : 0xe11125
          : i % 4 === 1
            ? 0xffebbb
            : 0xffad29,
      ),
    );
  }
  const wire = [];
  for (let j = 0; j < 900; j++) {
    const h = j / 900,
      a = h * tau * 4.55,
      r = 0.22 + h * 2.16;
    const p = new T.Vector3(
      Math.sin(a) * r,
      2.44 - h * 4.74 - 0.13 * Math.cos(a),
      Math.cos(a) * r,
    );
    wire.push(p);
    if (j % 4 === 0) lights.push(p.x, p.y, p.z);
    for (let k = 0; k < 2; k++)
      spark.push(
        p.x + rand() * 0.16 - 0.08,
        p.y + rand() * 0.2 - 0.1,
        p.z + 0.03,
      );
  }
  tree.add(
    new T.Mesh(
      new T.TubeGeometry(new T.CatmullRomCurve3(wire), 450, 0.013, 5),
      new T.MeshBasicMaterial({ color: ice ? 0xb3ecff : 0xffc05b }),
    ),
  );
  const glow = document.createElement("canvas");
  glow.width = glow.height = 128;
  const ctx = glow.getContext("2d")!,
    grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  ["#ffffffff", "#ffffffee", "#ffffff55", "#ffffff15", "#ffffff00"].forEach(
    (c, i) => grad.addColorStop([0, 0.12, 0.22, 0.5, 1][i], c),
  );
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const map = new T.CanvasTexture(glow);
  function dots(p: number[], size: number, lit = true) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    if (!lit)
      geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    const mat = new T.PointsMaterial(
      lit
        ? {
            map,
            color: ice ? 0xcaedff : 0xffb13e,
            transparent: true,
            blending: T.AdditiveBlending,
            depthWrite: false,
          }
        : { vertexColors: true },
    );
    const points = new T.Points(geo, mat);
    points.userData.size = size;
    tree.add(points);
    return points;
  }
  dots(pos, 0.041, false);
  dots(spark, 0.075);
  dots(lights, 0.38);
  dots(lights, 0.15).material.color.set(0xfffcd4);
  const shape = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      r = i % 2 ? 0.195 : 0.435;
    shape[i ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r);
  }
  shape.closePath();
  const star = new T.Mesh(
    new T.ExtrudeGeometry(shape, {
      depth: 0.08,
      bevelSize: 0.022,
      bevelThickness: 0.03,
      bevelSegments: 2,
    }),
    new T.MeshStandardMaterial({
      color: 0xffdf72,
      emissive: 0xffad20,
      emissiveIntensity: 0.82,
    }),
  );
  star.position.y = 2.86;
  tree.add(star);
  dots([0, 2.86, 0.2], 2.45);
  dots([0, 2.86, 0.21], 1);
  for (let i = 0; i < 7; i++) {
    const box = new T.Group(),
      size = [0.7, 0.54, 0.82, 0.47, 0.65, 0.48, 0.34][i];
    const ribbon = i % 2 ? 0x9e1020 : 0xffc562;
    for (const [x, y, z, c] of [
      [1, 0.87, 1, i % 2 ? 0xffdc92 : 0xb31321],
      [0.15, 0.9, 1.02, ribbon],
      [1.02, 0.91, 0.14, ribbon],
      [1.05, 0.18, 1.05, i % 2 ? 0xffcb74 : 0xca1d22],
    ]) {
      const m = new T.Mesh(
        new T.BoxGeometry(x, y, z),
        new T.MeshStandardMaterial({ color: c }),
      );
      if (y === 0.18) m.position.y = 0.32;
      box.add(m);
    }
    for (const sign of [-1, 1]) {
      const bow = new T.Mesh(
        new T.TorusGeometry(0.145, 0.03, 6, 18),
        new T.MeshStandardMaterial({ color: ribbon }),
      );
      bow.scale.y = 0.55;
      bow.position.set(sign * 0.12, 0.54, 0);
      bow.rotation.z = sign * 0.6;
      box.add(bow);
    }
    box.scale.setScalar(size);
    box.position.set(
      [-1.86, -1.21, 1.39, 1.99, -0.48, 0.23, 0.78][i],
      -2.94 + size * 0.45,
      1.6 + 0.45 * Math.sin(i),
    );
    box.rotation.y = i * 0.69 + 0.35;
    tree.add(box);
  }
  return { tree, map };
}
function Contents({
  snaps,
  snow,
  motion,
  fail,
  drag,
}: Props & {
  snaps: React.RefObject<(HTMLButtonElement | null)[]>;
  drag: { angle: number; held: boolean; start: number; move: boolean };
}) {
  const { tree, map } = useMemo(() => makeTree(snow), [snow]);
  const { size, gl } = useThree(),
    zoom = Math.min(size.height / 7.15, size.width / 5.95);
  const group = useRef<T.Group>(null);
  useEffect(() => {
    const el = gl.domElement;
    el.addEventListener("webglcontextlost", fail);
    return () => {
      el.removeEventListener("webglcontextlost", fail);
      tree.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.Points) {
          o.geometry.dispose();
          o.material.dispose();
          if (o instanceof T.InstancedMesh) o.dispose();
        }
      });
      map.dispose();
    };
  }, [tree, map, gl, fail]);
  const slow = useRef(0);
  useFrame(({ clock }, dt) => {
    if (!document.hidden && dt > 0.09 && dt < 0.9) {
      if (++slow.current > 45) fail();
    } else slow.current = Math.max(0, slow.current - 1);
    group.current!.rotation.y = drag.held
      ? drag.angle
      : motion
        ? Math.sin(clock.elapsedTime * 0.35) * 0.18
        : 0;
    const angle = group.current!.rotation.y;
    snaps.current.forEach((el, i) => {
      if (!el) return;
      const [x, y, z] = [
        [-0.74, 1.15, 1.14],
        [1.04, 0.02, 1.45],
        [-1.21, -1.22, 1.86],
      ][i];
      const depth = z * Math.cos(angle) - x * Math.sin(angle);
      el.style.width = zoom * 1.02 + "px";
      el.style.visibility = depth < -0.1 ? "hidden" : "visible";
      el.style.transform =
        "translate(-50%,-50%) translate(" +
        zoom * (x * Math.cos(angle) + z * Math.sin(angle)) +
        "px," +
        zoom * (0.075 * depth - y) +
        "px) rotate(" +
        [-12, 10, -8][i] +
        "deg)";
    });
    tree.children.forEach((o) => {
      if (o instanceof T.Points)
        o.material.size =
          o.userData.size *
          zoom *
          (motion && o.userData.size > 0.2
            ? 1 + 0.12 * Math.sin(clock.elapsedTime * 3)
            : 1);
    });
  });
  return (
    <>
      <OrthographicCamera
        makeDefault
        zoom={zoom}
        position={[0, 0.9, 12]}
        rotation={[-0.075, 0, 0]}
        near={0.1}
        far={50}
      />
      <ambientLight intensity={1.25} />
      <directionalLight position={[4, 6, 5]} intensity={2.6} />
      <directionalLight color="#ffe4ac" position={[-4, 3, 3]} intensity={2} />
      <group ref={group}>
        <primitive object={tree} />
      </group>
    </>
  );
}
export default function Tree(p: Props) {
  const snaps = useRef<(HTMLButtonElement | null)[]>([]);
  const drag = useRef({ angle: 0, held: false, start: 0, move: false }).current;
  return (
    <div
      className="tree"
      onPointerDown={(e) => {
        drag.move = false;
        drag.start = e.clientX;
        e.currentTarget.setPointerCapture(e.pointerId);
        if ((e.target as HTMLElement).closest("button"))
          e.currentTarget.releasePointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (e.buttons && Math.abs(e.clientX - drag.start) > 3) {
          drag.held = true;
          drag.move = true;
          drag.angle += (e.clientX - drag.start) * 0.013;
          drag.start = e.clientX;
        }
      }}
    >
      <Canvas
        dpr={[1, 1.5]}
        gl={{ alpha: true, antialias: true }}
        fallback={<span />}
      >
        <Contents snaps={snaps} {...p} drag={drag} />
      </Canvas>
      {p.images.map((src, i) => (
        <button
          key={src}
          ref={(el) => {
            snaps.current[i] = el;
          }}
          className="snap"
          style={{ position: "absolute", left: "50%", top: "50%" }}
          onClick={(e) => {
            if (!drag.move || !e.detail) p.onPhoto(i);
          }}
        >
          <img src={src} alt={"回忆 " + (i + 1)} />
        </button>
      ))}
    </div>
  );
}
