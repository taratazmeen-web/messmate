
const meals = [
  {
    name: "Breakfast",
    time: "7:30 AM – 9:00 AM",
    emoji: "🍳",
    dishes: ["Idli", "Sambar", "Coconut Chutney", "Tea"],
    status: "Serving now",
  },
  {
    name: "Lunch",
    time: "12:30 PM – 2:00 PM",
    emoji: "🍛",
    dishes: ["Steamed Rice", "Paneer Curry", "Rasam", "Curd"],
    status: "Upcoming",
  },
  {
    name: "Dinner",
    time: "7:30 PM – 9:00 PM",
    emoji: "🥘",
    dishes: ["Chapati", "Mixed Vegetable Kurma", "Dal", "Salad"],
    status: "Upcoming",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#F7F8F3] text-[#233D32]">
      <nav className="flex items-center justify-between border-b border-[#E5E9DF] bg-white px-6 py-5 md:px-12">
        <h1 className="text-2xl font-bold tracking-tight">
          Mess<span className="text-[#719477]">Mate.</span>
        </h1>

        <div className="hidden gap-8 text-sm font-medium md:flex">
          <a href="#" className="text-[#477451]">Dashboard</a>
          <a href="#" className="text-gray-500 hover:text-[#477451]">Menu</a>
          <a href="#" className="text-gray-500 hover:text-[#477451]">Feedback</a>
        </div>

        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E8EFE5] font-semibold">
          S
        </div>
      </nav>

      <div className="mx-auto max-w-6xl px-6 py-10 md:px-12">
        <section className="mb-10">
          <p className="mb-2 text-sm font-medium text-[#78917A]">
            YOUR MESS, SIMPLIFIED
          </p>
          <h2 className="text-3xl font-bold md:text-4xl">
            Good morning, Student!
          </h2>
          <p className="mt-2 text-gray-500">
            Here's what's cooking at your mess today.
          </p>
        </section>

        <section className="mb-10 rounded-3xl bg-[#294B3A] p-7 text-white md:p-10">
          <p className="text-sm text-[#C5D7C5]">TODAY'S MENU</p>
          <h3 className="mt-3 text-2xl font-semibold">
            Good food. Better days.
          </h3>
          <p className="mt-2 max-w-lg text-sm leading-6 text-[#D5E2D5]">
            Stay updated with your daily meals, share your feedback,
            and help make your mess better.
          </p>
          <button className="mt-6 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#294B3A] hover:bg-[#EAF0E7]">
            Explore today's menu →
          </button>
        </section>

        <section>
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold">Today's meals</h3>
              <p className="mt-1 text-sm text-gray-500">
                Monday · Sample menu
              </p>
            </div>
            <span className="rounded-full bg-[#E8EFE5] px-4 py-2 text-xs font-semibold text-[#477451]">
              3 meals
            </span>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {meals.map((meal) => (
              <article
                key={meal.name}
                className="rounded-2xl border border-[#E8EADF] bg-white p-6 shadow-sm"
              >
                <div className="mb-5 flex items-center justify-between">
                  <span className="text-3xl">{meal.emoji}</span>
                  <span className="rounded-full bg-[#F0F4ED] px-3 py-1 text-xs font-medium text-[#64816A]">
                    {meal.status}
                  </span>
                </div>

                <h4 className="text-lg font-bold">{meal.name}</h4>
                <p className="mt-1 text-xs text-gray-400">{meal.time}</p>

                <div className="my-5 border-t border-dashed border-gray-200" />

                <ul className="space-y-3 text-sm text-gray-600">
                  {meal.dishes.map((dish) => (
                    <li key={dish}>• {dish}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-10 flex flex-col justify-between gap-5 rounded-2xl border border-[#E5E9DF] bg-white p-6 md:flex-row md:items-center">
          <div>
            <h3 className="font-bold">How was your food today?</h3>
            <p className="mt-1 text-sm text-gray-500">
              Your feedback helps improve the mess experience.
            </p>
          </div>
          <button className="rounded-xl bg-[#477451] px-5 py-3 text-sm font-semibold text-white hover:bg-[#355D3F]">
            Give feedback →
          </button>
        </section>
      </div>
    </main>
  );
}
