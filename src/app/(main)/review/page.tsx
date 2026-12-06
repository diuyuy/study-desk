import { ReviewView } from "./_components/review-view";

export default function ReviewPage() {
  return (
    <div className="mx-auto flex min-h-full max-w-4xl flex-col gap-6 px-4 py-6 md:px-10 md:py-10">
      <h1 className="font-display text-h3 font-semibold md:text-h2">복습</h1>
      <ReviewView />
    </div>
  );
}
