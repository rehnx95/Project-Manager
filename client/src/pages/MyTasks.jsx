import { useState } from "react";
import { Link } from "react-router-dom";
import { projectsApi, tasksApi } from "../api/client.js";
import { useFetch } from "../hooks/useFetch.js";
import { Badge, Button, Field, LoadingState, PageTitle, Panel, formatDate } from "../components/Primitives.jsx";

const initialFilters = { search: "", priority: "", completed: "", sort: "created_at", order: "desc" };

export default function MyTasks() {
  const [filters, setFilters] = useState(initialFilters);
  const [query, setQuery] = useState({ ...initialFilters, page: "1", limit: "10" });
  const tasks = useFetch(() => tasksApi.list(query), Object.values(query));
  const projects = useFetch(projectsApi.list);
  const rows = Array.isArray(tasks.data?.items) ? tasks.data.items : [];
  const totalPages = Number(tasks.data?.pagination?.total_pages) || 1;
  const page = Number(query.page) || 1;
  const projectNames = new Map((projects.data || []).map((project) => [project.id, project.project_name]));

  function applyFilters(event) {
    event.preventDefault();
    setQuery({ ...filters, page: "1", limit: "10" });
  }

  function changePage(nextPage) {
    setQuery((current) => ({ ...current, page: String(nextPage) }));
  }

  return (
    <section>
      <PageTitle eyebrow="Workspace" title="My tasks" description="Tasks across every project you belong to." />
      <form className="filter-panel" onSubmit={applyFilters}>
        <Field label="Search" id="task-search">
          <input id="task-search" type="search" placeholder="Find a task…" value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} />
        </Field>
        <Field label="Priority" id="task-priority-filter">
          <select id="task-priority-filter" value={filters.priority} onChange={(event) => setFilters({ ...filters, priority: event.target.value })}>
            <option value="">All priorities</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
          </select>
        </Field>
        <Field label="Status" id="task-status-filter">
          <select id="task-status-filter" value={filters.completed} onChange={(event) => setFilters({ ...filters, completed: event.target.value })}>
            <option value="">All statuses</option><option value="false">To do</option><option value="true">Done</option>
          </select>
        </Field>
        <Field label="Sort by" id="task-sort">
          <select id="task-sort" value={filters.sort} onChange={(event) => setFilters({ ...filters, sort: event.target.value })}>
            <option value="created_at">Created</option><option value="due_date">Due date</option><option value="title">Title</option><option value="priority">Priority</option>
          </select>
        </Field>
        <Field label="Order" id="task-order">
          <select id="task-order" value={filters.order} onChange={(event) => setFilters({ ...filters, order: event.target.value })}>
            <option value="desc">Newest first</option><option value="asc">Oldest first</option>
          </select>
        </Field>
        <Button type="submit" tone="primary">Apply filters</Button>
      </form>
      <LoadingState loading={tasks.loading} error={tasks.error} empty={!rows.length} emptyText="No tasks match these filters." onRetry={tasks.refetch}>
        <Panel className="table-panel">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Task</th><th>Project</th><th>Priority</th><th>Due</th><th>Status</th></tr></thead>
              <tbody>
                {rows.map((task) => (
                  <tr key={task.id}>
                    <td><Link className="table-link" to={`/tasks/${task.id}`}>{task.title}</Link></td>
                    <td><Link className="muted-link" to={`/projects/${task.project_id}`}>{projectNames.get(task.project_id) || "Project"}</Link></td>
                    <td><Badge kind={`priority-${task.priority || "medium"}`}>{task.priority || "medium"}</Badge></td>
                    <td>{formatDate(task.due_date, { month: "short", day: "numeric" })}</td>
                    <td><Badge kind={task.completed ? "success" : "neutral"}>{task.completed ? "Done" : "To do"}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </LoadingState>
      <div className="pagination">
        <Button size="small" disabled={page <= 1} onClick={() => changePage(page - 1)}>Previous</Button>
        <span>Page {page} of {totalPages}</span>
        <Button size="small" disabled={page >= totalPages} onClick={() => changePage(page + 1)}>Next</Button>
      </div>
    </section>
  );
}
