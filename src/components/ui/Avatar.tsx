/** Adın baş harfleri; yanında ad zaten yazdığı için ekran okuyucuya söylenmez. */
export default function Avatar({ name }: { name: string }) {
  const words = name.trim().split(/\s+/);
  const initials = [words[0], words.length > 1 ? words.at(-1) : ""].map((w) => w?.[0] ?? "").join("");
  return (
    <span aria-hidden="true" className="avatar grid h-10 w-10 shrink-0 place-items-center rounded-full text-[13px] font-medium text-fg">
      {initials.toLocaleUpperCase("tr")}
    </span>
  );
}
