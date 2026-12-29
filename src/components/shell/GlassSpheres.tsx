/** Giriş kartının kenarlarından geçen cam küreler: dışarıda keskin, buzlu camın arkasında bulanık görünürler. */
const SPHERES = [
  "sphere -left-[118px] top-[150px] w-[236px]",
  "sphere sphere-b -right-[190px] bottom-[-56px] w-[380px]",
  "sphere sphere-b -bottom-[46px] left-[70px] w-[92px]",
  "sphere sphere-b left-[-300px] top-[330px] hidden w-[74px] lg:block",
  "sphere right-[-262px] top-[120px] hidden w-[108px] lg:block",
];

export default function GlassSpheres() {
  return (
    <div aria-hidden="true" className="enter-title pointer-events-none absolute inset-0">
      {SPHERES.map((s) => <i key={s} className={s} />)}
    </div>
  );
}
