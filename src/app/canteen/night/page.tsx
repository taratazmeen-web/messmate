
import StudentAreaMenu from "@/app/components/StudentAreaMenu";

export default function NightCanteenPage() {
  return (
    <StudentAreaMenu
      areaId="night_canteen"
      areaName="Night Canteen"
      categories={["Snacks", "Dinner"]}
    />
  );
}
