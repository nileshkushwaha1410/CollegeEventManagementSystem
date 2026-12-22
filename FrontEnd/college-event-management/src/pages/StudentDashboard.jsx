
import { Link, Navigate } from "react-router-dom";
import { useEvents } from "../context/EventContext";
import { getAnnouncements } from "../utils/announcements";
import { useEffect, useState } from "react";

import {
  getReadAnnouncementIds,
  getUnreadAnnouncementCount,
} from "../utils/notificationReadStatus";

function StudentDashboard() {
    const announcements = getAnnouncements();

const [readAnnouncementIds] = useState(() => {
  try {
    const user = JSON.parse(
      localStorage.getItem("currentUser") || "null"
    );

    return getReadAnnouncementIds(user?.id);
  } catch {
    return [];
  }
});

const unreadAnnouncementCount = getUnreadAnnouncementCount(
  (() => {
    try {
      return JSON.parse(
        localStorage.getItem("currentUser") || "null"
      )?.id;
    } catch {
      return null;
    }
  })(),
  announcements
);
    const { events } = useEvents();

  let currentUser = null;

  try {
    currentUser = JSON.parse(
      localStorage.getItem("currentUser") || "null"
    );
  } catch {
    currentUser = null;
  }

  const [registrationRecords, setRegistrationRecords] = useState([]);

  useEffect(() => {
  let cancelled = false;

  async function loadStudentRegistrations() {
    const token = localStorage.getItem("authToken");

    if (
      !currentUser ||
      currentUser.role !== "student" ||
      !token
    ) {
      setRegistrationRecords([]);
      return;
    }

    try {
      const response = await fetch(
        "https://college-event-management-system-api.onrender.com/api/registrations/my",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not load registrations."
        );
      }

      if (!cancelled && Array.isArray(data)) {
        setRegistrationRecords(
          data.filter((record) => record.status === "registered")
        );
      }
    } catch (error) {
      console.error("Student registrations loading failed:", error);

      if (!cancelled) {
        setRegistrationRecords([]);
      }
    }
  }

  loadStudentRegistrations();

  return () => {
    cancelled = true;
  };
}, [currentUser?.id, currentUser?.role]);

  // Only logged-in student accounts can access this page.
  if (!currentUser || currentUser.role !== "student") {
    return <Navigate to="/login" replace />;
  }


const registeredEvents = registrationRecords
  .map((record) => {
    const populatedEvent =
      record.event && typeof record.event === "object"
        ? record.event
        : null;

    const eventId =
      populatedEvent?._id ||
      populatedEvent?.id ||
      record.event;

    const event =
      events.find(
        (item) => String(item.id) === String(eventId)
      ) || populatedEvent;

    if (!event) return null;

    return {
      ...event,
      id: event._id || event.id,
    };
  })
  .filter(Boolean);


  const today = new Date();
today.setHours(0, 0, 0, 0);


const upcomingEvents = events.filter((event) => {
  if (!event.date) return false;

  // Supports both "October 20, 2026" and "2026-10-20"
  const eventDate = new Date(event.date);

  if (Number.isNaN(eventDate.getTime())) return false;

  // Compare calendar dates without time-of-day issues
  eventDate.setHours(0, 0, 0, 0);

  const todayDate = new Date(today);
  todayDate.setHours(0, 0, 0, 0);

  return eventDate >= todayDate;
});

const pastEvents = events.filter((event) => {
  if (!event.date) return false;

  const eventDate = new Date(event.date);

  if (Number.isNaN(eventDate.getTime())) return false;

  eventDate.setHours(0, 0, 0, 0);

  const todayDate = new Date(today);
  todayDate.setHours(0, 0, 0, 0);

  return eventDate < todayDate;
});


  function handleLogout() {
    localStorage.removeItem("currentUser");
    window.location.href = "/login";
  }


return (
  <main className="dashboard-page">
    <header className="dashboard-header">
      <div>
        <p className="eyebrow">STUDENT PORTAL</p>
        <h1>Student Dashboard</h1>
        <p>Welcome back, {currentUser.name}!</p>
        <p>{currentUser.email}</p>
      </div>

      <button onClick={handleLogout} className="login-button">
        Logout
      </button>
    </header>

    <section className="student-quick-links">
      <h2>Quick Links</h2>

      <Link to="/">Browse All Events</Link>

      <Link to="/my-registrations">
        Manage My Registrations
      </Link>

      <Link to="/scan-attendance" className="login-button">
        Scan Event QR
      </Link>

      <Link to="/student-notifications">
        View Notifications & Announcements
      </Link>

      <Link
        to="/student-notifications"
        className="dashboard-notifications-link"
      >
        Notifications & Announcements
        <span className="notification-count">
          {unreadAnnouncementCount}
        </span>
      </Link>

      <Link to="/student-profile">My Profile</Link>

      <Link to="/event-reminders">Event Reminders</Link>
    </section>

    <section className="dashboard-stats">
      <article className="dashboard-stat-card">
        <h3>Available Events</h3>
        <p>{events.length}</p>
      </article>

      <article className="dashboard-stat-card">
        <h3>My Registrations</h3>
        <p>{registeredEvents.length}</p>
      </article>

      <article className="dashboard-stat-card">
        <h3>Upcoming Events</h3>
        <p>{upcomingEvents.length}</p>
      </article>

      <article className="dashboard-stat-card">
        <h3>Past Events</h3>
        <p>{pastEvents.length}</p>
      </article>
    </section>

    <section className="dashboard-section">
      <div className="student-section-heading">
        <h2>Upcoming Events</h2>
        <span>{upcomingEvents.length} events</span>
      </div>

      {upcomingEvents.length === 0 ? (
        <div className="student-empty-state">
          <h3>No upcoming events available.</h3>
          <p>Check back later for new campus events.</p>
          <Link to="/">Browse All Events</Link>
        </div>
      ) : (
        <div className="dashboard-event-list">
          {upcomingEvents.map((event) => (
            <article
              className="dashboard-event-card"
              key={event.id}
            >
              <div>
                <h3>{event.icon} {event.title}</h3>
                <p>{event.category}</p>
                <p>Date: {event.date}</p>
                <p>Venue: {event.venue}</p>
                <p>{event.description}</p>
              </div>

              <Link to={`/events/${event.id}`}>
                View Event
              </Link>
            </article>
          ))}
        </div>
      )}
    </section>

    <section className="dashboard-section">
      <div className="student-section-heading">
        <h2>My Registered Events</h2>
        <Link to="/my-registrations">
          View All Registrations
        </Link>
      </div>

      {registeredEvents.length === 0 ? (
        <div className="student-empty-state">
          <h3>You haven't registered for any events yet.</h3>
          <p>Explore campus events and find something you enjoy!</p>
          <Link to="/">Browse Events</Link>
        </div>
      ) : (
        <div className="dashboard-event-list">
          {registeredEvents.map((event) => (
            <article
              className="dashboard-event-card"
              key={event.id}
            >
              <div>
                <h3>{event.title}</h3>
                <p>{event.category}</p>
                <p>Date: {event.date}</p>
                <p>Venue: {event.venue}</p>
              </div>

              <Link to={`/events/${event.id}`}>
                View Event
              </Link>
            </article>
          ))}
        </div>
      )}
    </section>

    <section className="dashboard-section">
      <div className="student-section-heading">
        <h2>Past Events</h2>
        <span>{pastEvents.length} events</span>
      </div>

      {pastEvents.length === 0 ? (
        <div className="student-empty-state">
          <h3>No past events yet.</h3>
          <p>Events will appear here after their dates have passed.</p>
        </div>
      ) : (
        <div className="dashboard-event-list">
          {pastEvents.map((event) => (
            <article
              className="dashboard-event-card"
              key={event.id}
            >
              <div>
                <h3>{event.icon} {event.title}</h3>
                <p>{event.category}</p>
                <p>Date: {event.date}</p>
                <p>Venue: {event.venue}</p>
              </div>

              <Link to={`/events/${event.id}`}>
                View Event
              </Link>
            </article>
          ))}
        </div>
      )}
    </section>

    <footer className="dashboard-footer">
      <Link to="/">Home</Link>
    </footer>
  </main>
);


}

export default StudentDashboard;
