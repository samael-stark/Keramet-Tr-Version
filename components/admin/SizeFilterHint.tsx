import { areaLabel, areaOption, sizeToArea } from "@/lib/rug-size";

// Shows which shop "Boyut" (m²) filter a rug will appear under, worked out
// from the width/length entered in the admin form.
export default function SizeFilterHint({ size }: { size: string }) {
  const area = sizeToArea(size);
  const option = areaOption(size);

  return (
    <p className="mt-2 text-sm text-gray-600">
      Shop size filter:{" "}
      {area !== null && option !== null ? (
        <>
          <b className="text-custom-accent">{areaLabel(option)}</b>{" "}
          <span className="text-gray-500">
            (actual {area.toLocaleString("tr-TR", { maximumFractionDigits: 2 })} m²)
          </span>
        </>
      ) : (
        <span className="text-gray-500">enter width and length</span>
      )}
    </p>
  );
}
