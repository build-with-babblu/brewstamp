import CardView from "./view";

export default async function CardPage({ params }) {
  const { id } = await params;
  return <CardView id={id} />;
}
