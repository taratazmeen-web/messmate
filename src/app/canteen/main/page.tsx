
import StudentAreaMenu from "@/app/components/StudentAreaMenu";

export default function MainCanteenPage() {
  return (
    <StudentAreaMenu
      areaId="main_canteen"
      areaName="Main Canteen"
      categories={["Breakfast", "Lunch", "Snacks", "Dinner"]}
    />
  );
}
