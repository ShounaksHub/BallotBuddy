import Link from "next/link";

export default function AdminPage() {
  return (
    <main className="appShell">
      <section className="heroBand">
        <div className="heroCopy">
          <span className="eyebrow">Project note</span>
          <h1>BallotBuddy is focused on civic learning.</h1>
          <p>
            The challenge submission is the public assistant on the home page.
            This route is intentionally minimal so the repository stays focused
            and easy to review.
          </p>
          <div className="heroActions">
            <Link href="/">Open assistant</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
