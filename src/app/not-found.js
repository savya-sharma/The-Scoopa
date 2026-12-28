import TransitionLink from "@/components/core/TransitionLink";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <section className="not-found" data-page-chapter="hello">
      <p className="t-label">Error 404</p>
      <h1 className="t-display">This scoop melted.</h1>
      <p className="t-lead">The page you were looking for isn&apos;t here.</p>
      <TransitionLink href="/" className="btn">
        <span className="btn__label">Back to Scoopa</span>
      </TransitionLink>
    </section>
  );
}
