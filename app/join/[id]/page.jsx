import Join from "./join";

export default async function JoinPage({ params }) {
  const { id } = await params;
  return <Join id={id} />;
}
