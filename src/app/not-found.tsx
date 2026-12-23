import Link from "next/link";

export default function NotFound() {
  return (
    <div className="pad stack">
      <h1>This page does not exist</h1>
      <p>The interview may have been deleted, or it belongs to another account.</p>
      <Link className="btn" href="/">
        Go to start
      </Link>
    </div>
  );
}
