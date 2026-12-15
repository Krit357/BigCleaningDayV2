import React, { useRef, useState, useEffect } from "react";
import "./DayOff.css";

const API_BASE = import.meta.env.DEV ? "http://localhost:3001" : "";

const ANNUAL_DAYS_OFF = 3;

const DayOff = () => {
  const [employees, setEmployees] = useState([]);
  const dialogRef = useRef(null);

  useEffect(() => {
    fetch(`${API_BASE}/api/day-off`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch employee data");
        return res.json();
      })
      .then((records) => setEmployees(records))
      .catch(console.error);
  }, []);

  function getVacationBalance(employee, date = new Date()) {
    const [day, month, year] = bangkokDateFormatter.format(date).split("/");
    const today = `${year}-${month}-${day}`;

    if (today < employee.startDate) {
      return { cycle: null, total: 0, used: 0, remaining: 0 };
    }

    let completedYears = Number(year) - Number(employee.startDate.slice(0, 4));

    if (today.slice(5) < employee.startDate.slice(5)) {
      completedYears -= 1;
    }

    const total = employee.vacation + completedYears;
    const usage = employee.vacationUsage;
    const used = usage?.cycle === completedYears ? usage.used : 0;

    return {
      cycle: completedYears,
      total,
      used,
      remaining: Math.max(0, total - used),
    };
  }

  function handleUseVacationDay(employeeId) {
    const today = new Date();

    setEmployees((currentEmployees) =>
      currentEmployees.map((employee) => {
        if (employee._id !== employeeId) return employee;

        const balance = getVacationBalance(employee, today);
        if (balance.remaining <= 0) return employee;

        return {
          ...employee,
          vacationUsage: {
            cycle: balance.cycle,
            used: balance.used + 1,
          },
        };
      }),
    );
  }

  async function handleAddEmployee(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);
    const name = data.get("name").trim();

    if (!name) {
      form.elements.namedItem("name").focus();
      return;
    }

    const newEmployee = {
      name,
      startDate: data.get("startDate"),
      daysOff: Number(data.get("daysOff")),
      vacation: Number(data.get("vacation")),
    };

    try {
      const res = await fetch(`${API_BASE}/api/day-off`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newEmployee),
      });

      if (!res.ok) {
        throw new Error("Failed to add employee");
      }

      const savedEmployee = await res.json();

      setEmployees((prev) => [...prev, savedEmployee]);

      form.reset();
      dialogRef.current.close();
    } catch (error) {
      console.error(error);
    }
  }

  async function handleDeleteEmployee(employeeId) {
    try {
      const res = await fetch(`${API_BASE}/api/day-off?id=${employeeId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        throw new Error("Failed to delete employee");
      }

      setEmployees((currentEmployees) =>
        currentEmployees.filter((e) => e._id !== employeeId),
      );
    } catch (error) {
      console.error(error);
    }
  }

  function resetDayOff() {
    setEmployees((currentEmployees) =>
      currentEmployees.map((employee) => ({
        ...employee,
        daysOff: ANNUAL_DAYS_OFF,
      })),
    );
  }

  function getCurrentYear() {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Bangkok",
      year: "numeric",
    }).format(new Date());
  }

  function reduceDaysOff(employeeId) {
    setEmployees((currentEmployees) =>
      currentEmployees.map((e) =>
        e._id === employeeId
          ? { ...e, daysOff: Math.max(0, e.daysOff - 1) }
          : e,
      ),
    );
  }

  function addDaysOff(employeeId) {
    setEmployees((currentEmployees) =>
      currentEmployees.map((e) =>
        e._id === employeeId
          ? { ...e, daysOff: Math.min(3, e.daysOff + 1) }
          : e,
      ),
    );
  }

  const bangkokDateFormatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  return (
    <div className="day-off-container">
      <h1>Day Off</h1>

      <button type="button" onClick={() => dialogRef.current.showModal()}>
        Add New Employee
      </button>

      <button type="button" onClick={resetDayOff}>
        Reset Days Off
      </button>

      <ul className="day-off-list-container">
        {employees.map((employee) => (
          <li className="day-off-list-item" key={employee._id}>
            <strong>{employee.name}</strong>

            <p>
              Total Days Off:{" "}
              <button
                type="button"
                disabled={employee.daysOff === 0}
                onClick={() => reduceDaysOff(employee._id)}
              >
                -
              </button>{" "}
              {employee.daysOff}
              <button
                type="button"
                disabled={employee.daysOff === 3}
                onClick={() => addDaysOff(employee._id)}
              >
                +
              </button>
            </p>

            <div>
              <p>
                Vacation Days: {getVacationBalance(employee).remaining}
                {" / "}
                {getVacationBalance(employee).total}
              </p>

              <button
                type="button"
                onClick={() => handleUseVacationDay(employee._id)}
                disabled={getVacationBalance(employee).remaining <= 0}
              >
                Use 1 Vacation Day
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleDeleteEmployee(employee._id)}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        className="day-off-dialog"
        aria-labelledby="add-employee-title"
      >
        <h2 id="add-employee-title">Add New Employee</h2>

        <form onSubmit={handleAddEmployee}>
          <label>
            Employee Name
            <input name="name" type="text" required />
          </label>

          <label>
            Start Date
            <input name="startDate" type="date" required />
          </label>

          <label>
            Total Days Off
            <input
              name="daysOff"
              type="number"
              min="0"
              step="1"
              defaultValue={ANNUAL_DAYS_OFF}
              required
            />
          </label>

          <label>
            Base Vacation Days
            <input
              name="vacation"
              type="number"
              min="0"
              step="1"
              defaultValue={6}
              required
            />
          </label>

          <div className="day-off-dialog-actions">
            <button type="button" onClick={() => dialogRef.current.close()}>
              Cancel
            </button>
            <button type="submit">Add Employee</button>
          </div>
        </form>
      </dialog>
    </div>
  );
};

export default DayOff;
