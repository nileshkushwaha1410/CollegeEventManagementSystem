
import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useEvents } from "../context/EventContext";
import { exportCsv } from "../utils/exportCsv";

function readStorage(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function AdminAnalytics() {
  const { events } = useEvents();
  const [registrations, setRegistrations] = useState([]);
const [attendance, setAttendance] = useState([]);
const [feedback, setFeedback] = useState([]);
const [analyticsLoading, setAnalyticsLoading] = useState(true);
const [analyticsError, setAnalyticsError] = useState("");

  let currentUser = null;

  try {
    currentUser = JSON.parse(
      localStorage.getItem("currentUser") || "null"
    );
  } catch {
    currentUser = null;
  }

  useEffect(() => {
  const fetchAnalyticsData = async () => {
    try {
      setAnalyticsLoading(true);
      setAnalyticsError("");

      const token = localStorage.getItem("authToken");

      if (!token) {
        throw new Error("Admin authentication token not found. Please log in again.");
      }

      const API_URL = "https://college-event-management-system-api.onrender.com/api/registrations";

      const headers = {
        Authorization: `Bearer ${token}`,
      };

      const [registrationResponse, attendanceResponse, feedbackResponse] =
  await Promise.all([
    fetch(`${API_URL}/admin/all`, { headers }),
    fetch(`${API_URL}/admin/attendance`, { headers }),
    fetch(
      "https://college-event-management-system-api.onrender.com/api/feedback/admin/all",
      { headers }
    ),
  ]);

           if (
        !registrationResponse.ok ||
        !attendanceResponse.ok ||
        !feedbackResponse.ok
      ) {
        throw new Error("Unable to load analytics data from the server.");
      }

      const registrationData = await registrationResponse.json();
      const attendanceData = await attendanceResponse.json();
      const feedbackData = await feedbackResponse.json();

      setRegistrations(
        Array.isArray(registrationData) ? registrationData : []
      );

      setAttendance(
        Array.isArray(attendanceData.records)
          ? attendanceData.records
          : []
      );

      setFeedback(
  Array.isArray(feedbackData) ? feedbackData : []
);

    } catch (error) {
      console.error("Analytics loading error:", error);
      setAnalyticsError(error.message);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  fetchAnalyticsData();
}, []);

  if (!currentUser || currentUser.role !== "admin") {
    return <Navigate to="/login" replace />;
  }

// Use backend registration records from MongoDB.
const activeRegistrations = registrations.filter(
  (record) =>
    record &&
    (record.status === "registered" || record.status === "attended")
);

const totalRegistrations = activeRegistrations.length;

const hasStudentRegistrationData = activeRegistrations.some(
  (record) =>
    record.student &&
    typeof record.student === "object"
);

const totalAttendance = attendance.length;

const attendanceRate =
  totalRegistrations > 0
    ? Math.min(
        100,
        (totalAttendance / totalRegistrations) * 100
      )
    : null;

// Category-wise event statistics.
const categoryStats = Object.entries(
  events.reduce((result, event) => {
    const category = event.category || "Other";
    result[category] = (result[category] || 0) + 1;
    return result;
  }, {})
)
  .map(([category, count]) => ({ category, count }))
  .sort((a, b) => b.count - a.count);

const maxCategoryCount = Math.max(
  1,
  ...categoryStats.map((item) => item.count)
);

// Event-wise registration and attendance reports.
const eventReports = events.map((event) => {
  const eventId = String(event.id);

  const eventRegistrations = activeRegistrations.filter(
    (record) =>
      String(record.event?._id || record.event) === eventId
  );

  const eventAttendance = attendance.filter(
    (record) =>
      String(record.event?._id || record.event) === eventId
  );

  const eventRate =
    eventRegistrations.length > 0
      ? Math.min(
          100,
          (eventAttendance.length / eventRegistrations.length) * 100
        )
      : null;

  return {
    ...event,
    registrationCount: eventRegistrations.length,
    attendanceCount: eventAttendance.length,
    attendanceRate: eventRate,
  };
});

  // Read saved event feedback without changing existing analytics.
  
  const averageFeedbackRating =
    feedback.length > 0
      ? feedback.reduce(
          (total, item) => total + Number(item.rating || 0),
          0
        ) / feedback.length
      : null;

      const feedbackEventReports = events.map((event) => {
  const eventFeedback = feedback.filter(
    (item) => {
      const feedbackEventId =
        item.event?._id ||
        item.event?.id ||
        item.eventId;

      return String(feedbackEventId) === String(event.id);
    }
  );

  const average =
    eventFeedback.length > 0
      ? eventFeedback.reduce(
          (total, item) => total + Number(item.rating || 0),
          0
        ) / eventFeedback.length
      : null;

  return {
    id: event.id,
    title: event.title,
    feedbackCount: eventFeedback.length,
    averageRating: average,
  };
});


  const highestRatedEvent = [...feedbackEventReports]
    .filter((event) => event.averageRating !== null)
    .sort((a, b) => {
      if (b.averageRating !== a.averageRating) {
        return b.averageRating - a.averageRating;
      }
      return b.feedbackCount - a.feedbackCount;
    })[0];

  // Prepare backend registration records for CSV export.
const registrationExportRows = registrations.map((record) => ({
  eventId: record.event?._id || record.event || "",
  eventTitle: record.event?.title || "Unknown event",
  studentId: record.student?._id || "",
  studentName: record.student?.name || "",
  studentEmail: record.student?.email || "",
  status: record.status || "",
  registeredAt: record.registeredAt || "",
}));

// Prepare backend attendance records for CSV export.
const attendanceExportRows = attendance.map((record) => ({
  eventId: record.event?._id || record.event || "",
  eventTitle: record.event?.title || "Unknown event",
  studentId: record.student?._id || "",
  studentName: record.student?.name || "",
  studentEmail: record.student?.email || "",
  status: record.status || "attended",
}));

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <div>
          <span className="eyebrow">ADMINISTRATION</span>
          <h1>Analytics &amp; Reports</h1>
          <p>
            Review event activity, registrations, and recorded attendance.
          </p>
        </div>

        <Link
          to="/admin-dashboard"
          className="login-button"
        >
          Back to Dashboard
        </Link>
      </header>

     {analyticsLoading && (
  <p>Loading analytics data from server...</p>
)}

{analyticsError && (
  <p style={{ color: "red" }}>{analyticsError}</p>
)}

      {/* Summary cards */}
      <section className="dashboard-stats">
        <article className="dashboard-stat-card">
          <h3>Total Events</h3>
          <p>{events.length}</p>
        </article>

        <article className="dashboard-stat-card">
          <h3>Total Registrations</h3>
          <p>{totalRegistrations}</p>
          <small>
            {hasStudentRegistrationData
              ? "Student registration records"
              : "Saved event-ID entries; not a student total"}
          </small>
        </article>

        <article className="dashboard-stat-card">
          <h3>Recorded Attendance</h3>
          <p>{totalAttendance}</p>
          <small>Unique attendance entries saved</small>
        </article>

        <article className="dashboard-stat-card">
          <h3>Attendance Rate</h3>
          <p>
            {attendanceRate === null
              ? "N/A"
              : `${attendanceRate.toFixed(1)}%`}
          </p>
          <small>
            {attendanceRate === null
              ? "Requires student-specific registration records"
              : "Based on saved registration and attendance records"}
          </small>
        </article>
      </section>

      
  <section className="dashboard-stats">
    <article className="dashboard-stat-card">
      <h3>Total Feedback</h3>
      <p>{feedback.length}</p>
      <small>Saved student submissions</small>
    </article>

    <article className="dashboard-stat-card">
      <h3>Average Rating</h3>
      <p>
        {averageFeedbackRating === null
          ? "N/A"
          : `${averageFeedbackRating.toFixed(1)} / 5`}
      </p>
      <small>Across submitted feedback</small>
    </article>

    <article className="dashboard-stat-card">
      <h3>Highest-Rated Event</h3>
      <p>
        {highestRatedEvent
          ? `${highestRatedEvent.averageRating.toFixed(1)} / 5`
          : "N/A"}
      </p>
      <small>
        {highestRatedEvent
          ? highestRatedEvent.title
          : "No feedback received yet"}
      </small>
    </article>
  </section>


      {/* Category report */}
      <section className="dashboard-section">
        <div className="student-section-heading">
          <h2>Category-wise Event Statistics</h2>
        </div>

        {categoryStats.length === 0 ? (
          <p>No events are available for reporting yet.</p>
        ) : (
          <div style={{ display: "grid", gap: "20px" }}>
            {categoryStats.map((item) => (
              <div key={item.category}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "12px",
                    marginBottom: "8px",
                  }}
                >
                  <strong>{item.category}</strong>
                  <span>
                    {item.count} event{item.count === 1 ? "" : "s"}
                  </span>
                </div>

                <div
                  style={{
                    width: "100%",
                    height: "12px",
                    background: "#e5e7eb",
                    borderRadius: "20px",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${
                        (item.count / maxCategoryCount) * 100
                      }%`,
                      height: "100%",
                      background: "#4f46e5",
                      borderRadius: "20px",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Event-wise report */}
      <section className="dashboard-section">
  <div
    className="student-section-heading"
    style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      flexWrap: "wrap",
      gap: "12px",
    }}
  >
    <h2>Event-wise Reports</h2>

    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "10px",
      }}
    >
      <button
        type="button"
        className="login-button"
        onClick={() =>
          exportCsv(
            "event-registrations.csv",
            registrationExportRows
          )
        }
      >
        Export Registrations CSV
      </button>

      <button
        type="button"
        className="login-button"
        onClick={() =>
          exportCsv(
            "event-attendance.csv",
            attendanceExportRows
          )
        }
      >
        Export Attendance CSV
      </button>
    </div>
  </div>

        {eventReports.length === 0 ? (
          <p>No events are available for reporting yet.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                textAlign: "left",
              }}
            >
              <thead>
                <tr>
                  <th style={{ padding: "12px" }}>Event</th>
                  <th style={{ padding: "12px" }}>Category</th>
                  <th style={{ padding: "12px" }}>Registrations</th>
                  <th style={{ padding: "12px" }}>Attendance</th>
                  <th style={{ padding: "12px" }}>Attendance Rate</th>
                </tr>
              </thead>

              <tbody>
                {eventReports.map((event) => (
                  <tr key={event.id}>
                    <td style={{ padding: "12px" }}>
                      <strong>{event.title}</strong>
                      <br />
                      <small>{event.date}</small>
                    </td>

                    <td style={{ padding: "12px" }}>
                      {event.category || "Other"}
                    </td>

                    <td style={{ padding: "12px" }}>
                      {event.registrationCount}
                      {!hasStudentRegistrationData &&
                        event.registrationCount > 0 &&
                        " (legacy entry)"}
                    </td>

                    <td style={{ padding: "12px" }}>
                      {event.attendanceCount}
                    </td>

                    <td style={{ padding: "12px" }}>
                      {event.attendanceRate === null
                        ? "N/A"
                        : `${event.attendanceRate.toFixed(1)}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p style={{ marginTop: "16px", fontSize: "14px" }}>
          Note: Registration and attendance statistics are fetched directly
from the backend. Cancelled registrations are excluded from the
active registration count.
        </p>
      </section>

        
  <section className="dashboard-section">
    <div className="student-section-heading">
      <h2>Event Feedback Ratings</h2>
    </div>

    {feedbackEventReports.length === 0 ? (
      <p>No events are available for feedback reporting yet.</p>
    ) : (
      <div style={{ overflowX: "auto" }}>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            textAlign: "left",
          }}
        >
          <thead>
            <tr>
              <th style={{ padding: "12px" }}>Event</th>
              <th style={{ padding: "12px" }}>Feedback Count</th>
              <th style={{ padding: "12px" }}>Average Rating</th>
            </tr>
          </thead>

          <tbody>
            {feedbackEventReports.map((event) => (
              <tr key={event.id}>
                <td style={{ padding: "12px" }}>
                  {event.title}
                </td>
                <td style={{ padding: "12px" }}>
                  {event.feedbackCount}
                </td>
                <td style={{ padding: "12px" }}>
                  {event.averageRating === null
                    ? "No ratings yet"
                    : `${event.averageRating.toFixed(1)} / 5`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </section>


      <footer className="dashboard-footer">
        <Link to="/admin-attendance">QR Attendance</Link>
        {" · "}
        <Link to="/">Home</Link>
      </footer>
    </main>
  );
}

export default AdminAnalytics;
