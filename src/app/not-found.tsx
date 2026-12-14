import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card mx-auto mt-10 max-w-md p-10 text-center">
      <div className="text-[13px] font-semibold uppercase tracking-wider text-steel">404</div>
      <h1 className="mt-2 text-xl font-semibold text-midnight">Page not found</h1>
      <p className="mt-2 text-sm text-steel">This screen is not part of the demo.</p>
      <Link href="/" className="btn-primary mt-6">Back to dashboard</Link>
    </div>
  );
}
