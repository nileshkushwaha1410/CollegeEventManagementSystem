
import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useEvents } from "../context/EventContext";
import "./StudentEventReminders.css";

function parseEventDate(value) {
  if (!value) return null;

  const text = String(value).trim();
  const isoDate = text.match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (isoDate) {
    const date = new Date(
      Number(isoDate[1]),
      Number(isoDate[2]) - 1,
      Number(isoDate[3])
    );

    if (
      date.getFullYear() === Number(isoDate[1]) &&
      date.getMonth() === Number(isoDate[2]) - 1 &&
      date.getDate() === Number(isoDate[3])
    ) {
      return date;
    }

    return null;
  }

  const parsed = new Date(text);

  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return new Date(
    parsed.getFullYear(),
    parsed.getMonth(),
    parsed.getDate()
  );
}

function getDayNumber(date) {
  return Math.floor(
    Date.UTC(
      date.getFullYear(),
      date.getMonth(),
      date.getDate()
    ) / 86400000
  );
}



function StudentEventReminders() {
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

  async function loadRegistrations() {
    const token = localStorage.getItem("authToken");

    if (!currentUser || currentUser.role !== "student" || !token) {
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
        throw new Error(data.message || "Could not load registrations.");
      }

      if (!cancelled && Array.isArray(data)) {
        setRegistrationRecords(
          data.filter((record) => record.status === "registered")
        );
      }
    } catch (error) {
      console.error("Failed to load event reminders:", error);

      if (!cancelled) {
        setRegistrationRecords([]);
      }
    }
  }

  loadRegistrations();

  return () => {
    cancelled = true;
  };
}, [currentUser?.id, currentUser?.role]);

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (currentUser.role !== "student") {
    return <Navigate to="/admin-dashboard" replace />;
  }

const today = new Date();
const todayNumber = getDayNumber(today);
const eventList = Array.isArray(events) ? events : [];

const reminders = registrationRecords
  .map((record) => {
    const registeredEvent =
      record.event && typeof record.event === "object"
        ? record.event
        : null;

    if (!registeredEvent) return null;

    const eventId = registeredEvent._id || registeredEvent.id;

    const event =
      eventList.find(
        (item) => String(item.id) === String(eventId)
      ) || registeredEvent;

    const eventDate = parseEventDate(event.date);

    if (!eventDate) return null;

    const daysLeft = getDayNumber(eventDate) - todayNumber;

    if (daysLeft < 0) return null;

    return {
      ...event,
      id: event._id || event.id,
      reminderDate: eventDate,
      daysLeft,
    };
  })
  .filter(Boolean)
  .sort((a, b) => a.daysLeft - b.daysLeft);
  

  function getReminderLabel(daysLeft) {
    if (daysLeft === 0) return "Happening Today";
    if (daysLeft === 1) return "Happening Tomorrow";
    return `In ${daysLeft} days`;
  }

  return (
    <main className="event-reminders-page">
      <section className="event-reminders-container">
        <header className="event-reminders-header">
          <p className="event-reminders-eyebrow">
            STUDENT PORTAL
          </p>

          <h1>My Event Reminders</h1>

          <p>
            Stay updated on upcoming events you have registered for.
          </p>

          <div className="reminders-count">
            {reminders.length} upcoming{" "}
            {reminders.length === 1 ? "event" : "events"}
          </div>
        </header>

        {reminders.length === 0 ? (
          <section className="reminders-empty">
            <h2>No upcoming events</h2>
            <p>
              You have no upcoming registered events right now.
              Explore events and register to see reminders here.
            </p>

            <Link to="/" className="reminders-primary-link">
              Explore Events
            </Link>
          </section>
        ) : (
          <div className="reminders-list">
            {reminders.map((event) => (
              <article
                className="reminder-card"
                key={event.id}
              >
                <div className="reminder-card-top">
                  <span
                    className={
                      event.daysLeft <= 1
                        ? "reminder-badge urgent"
                        : "reminder-badge"
                    }
                  >
                    {getReminderLabel(event.daysLeft)}
                  </span>

                  <span className="reminder-category">
                    {event.category || "College Event"}
                  </span>
                </div>

                <h2>{event.title || "Untitled Event"}</h2>

                <p className="reminder-date">
                  <strong>Date:</strong>{" "}
                  {event.reminderDate.toLocaleDateString(
                    "en-IN",
                    {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    }
                  )}
                </p>

                <p className="reminder-venue">
                  <strong>Venue:</strong>{" "}
                  {event.venue || event.location || "To be announced"}
                </p>

                <div className="reminder-card-actions">
                  <Link
                    to={`/events/${event.id}`}
                    className="reminders-primary-link"
                  >
                    View Event
                  </Link>

                  <Link
                    to="/my-registrations"
                    className="reminders-secondary-link"
                  >
                    My Registrations
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}

        <Link
          to="/student-dashboard"
          className="reminders-back-link"
        >
          ← Back to Student Dashboard
        </Link>
      </section>
    </main>
  );
}

export default StudentEventReminders;
