import Link from "next/link";
import { connection } from "next/server";
import { learnerName, learnerRows } from "@/lib/v2/admin";
import { dateTime } from "@/lib/v2/format";
import { PageHeader } from "@/components/PageHeader";

export const metadata = { title: "Interns" };

export default async function AdminPage() {
  await connection();
  const rows = await learnerRows();
  return (
    <>
      <PageHeader title="Interns" lead="Each intern's progress and submitted answers. Interns move on as soon as they submit; nothing here waits for approval. Draft answers are private to the intern and never appear here." />

      {!rows.length ? (
        <section className="ob-card ob-card--outlined gl-empty" aria-label="No interns yet">
          <p className="ob-p">No interns to show yet. An intern appears here once they have an account.</p>
        </section>
      ) : (
        <div className="gl-table gl-admintable" role="region" aria-label="Interns" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th scope="col">Intern</th>
                <th scope="col">Modules complete</th>
                <th scope="col">Lessons complete</th>
                <th scope="col">Current module</th>
                <th scope="col">Last activity</th>
                <th scope="col">
                  <span className="sr-only">Open</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ learner, view, lastActivity }) => (
                <tr key={learner.id}>
                  <th scope="row" data-label="Intern">
                    {learnerName(learner)}
                    {learner.name && learner.email ? <span className="ob-meta gl-admintable__sub">{learner.email}</span> : null}
                  </th>
                  <td data-label="Modules complete">
                    {view.modulesComplete} of {view.moduleCount}
                  </td>
                  <td data-label="Lessons complete">
                    {view.lessonsComplete} of {view.lessonCount}
                  </td>
                  <td data-label="Current module">{view.complete ? "Course complete" : `Module ${view.current}`}</td>
                  <td data-label="Last activity">{lastActivity ? dateTime(lastActivity) : "No activity yet"}</td>
                  <td>
                    <Link className="gl-link" href={`/admin/interns/${encodeURIComponent(learner.id)}`} aria-label={`View progress: ${learnerName(learner)}`}>
                      View progress
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
