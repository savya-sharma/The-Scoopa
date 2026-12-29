// A page's placeholder: just the page's name, in the middle of the screen
// (until the page's own content is ready). Styles: layout/pages.css → .page-name
export default function PageName({ name }) {
  return (
    <section className="page-name">
      <h1 className="page-name__title">{name}</h1>
    </section>
  );
}
