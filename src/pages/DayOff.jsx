import React, { useRef, useState, useEffect } from "react";
import "./DayOff.css";

const STORAGE_KEY = "day-off-employees";
const ANNUAL_DAYS_OFF = 3;

const ListEmployeeDayOff = () => [];

const DayOff = () => {
  const [employees, setEmployees] = useState(loadEmployees);
  const dialogRef = useRef(null);

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        year: getCurrentYear(),
        employees,
      }),
    );
  }, [employees]);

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
        if (employee.id !== employeeId) return employee;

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

  function handleAddEmployee(event) {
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
      DaysOff: Number(data.get("daysOff")),
      vacation: Number(data.get("vacation")),
    };

    setEmployees((currentEmployees) => {
      const maxId = currentEmployees.reduce(
        (max, employee) => Math.max(max, employee.id),
        0,
      );

      return [...currentEmployees, { ...newEmployee, id: maxId + 1 }];
    });

    form.reset();
    dialogRef.current.close();
  }

  function resetDayOff() {
    setEmployees((currentEmployees) =>
      currentEmployees.map((employee) => ({
        ...employee,
        DaysOff: ANNUAL_DAYS_OFF,
      })),
    );
  }

  function getCurrentYear() {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Bangkok",
      year: "numeric",
    }).format(new Date());
  }

  function loadEmployees() {
    const savedData = localStorage.getItem(STORAGE_KEY);
    if (!savedData) return ListEmployeeDayOff();

    const { year, employees } = JSON.parse(savedData);
    if (year === getCurrentYear()) return employees;

    return employees.map((employee) => ({
      ...employee,
      DaysOff: ANNUAL_DAYS_OFF,
    }));
  }

  function reduceDaysOff(employeeId) {
    setEmployees((currentEmployees) =>
      currentEmployees.map((e) =>
        e.id === employeeId ? { ...e, DaysOff: Math.max(0, e.DaysOff - 1) } : e,
      ),
    );
  }

  function addDaysOff(employeeId) {
    setEmployees((currentEmployees) =>
      currentEmployees.map((e) =>
        e.id === employeeId ? { ...e, DaysOff: e.DaysOff + 1 } : e,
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
          <li className="day-off-list" key={employee.id}>
            <strong>{employee.name}</strong>

            <p>
              Total Days Off:{" "}
              <button type="button" onClick={() => reduceDaysOff(employee.id)}>
                -
              </button>{" "}
              {employee.DaysOff}
            </p>

            <div>
              <p>
                Vacation Days: {getVacationBalance(employee).remaining}
                {" / "}
                {getVacationBalance(employee).total}
              </p>

              <button
                type="button"
                onClick={() => handleUseVacationDay(employee.id)}
                disabled={getVacationBalance(employee).remaining <= 0}
              >
                Use 1 Vacation Day
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                setEmployees((currentEmployees) =>
                  currentEmployees.filter((e) => e.id !== employee.id),
                )
              }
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
