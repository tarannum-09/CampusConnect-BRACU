// This page lets students use email codes and admins use their separate password login.
import { useState } from "react";
import { authApi, saveAuth } from "./authApi";

const field = "min-h-11 w-full rounded-xl border border-kd-line px-4";

export default function AuthPage({ mode }) {
  const [role, setRole] = useState("student");
  const [step, setStep] = useState("details");
  const [demoMode, setDemoMode] = useState(false);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [loading, setLoading] = useState(false);
  const [adminRequestSent, setAdminRequestSent] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const register = mode === "register";

  // This function displays the current request error and clears old success text.
  function showError(problem) {
    setError(problem.message);
    setMessage("");
  }

  // This function saves a login token and opens the correct CampusConnect page.
  function signedIn(data) {
    saveAuth(data);
    if (data.user.role === "campus_admin") {
      window.location.assign("/campus-admin");
    } else if (data.user.role === "admin" && data.user.section === "khabar-dabar") {
      window.location.assign("/khabar-dabar");
    } else {
      window.location.assign("/dashboard");
    }
  }

  // This function submits student codes, demo login, or the separate admin form.
  async function submit(event) {
    event.preventDefault();
    if (loading || (register && role === "admin" && adminRequestSent)) return;
    setError("");
    setMessage("");
    setLoading(true);
    try {
      if (role === "admin") {
        if (register) {
          const result = await authApi.registerAdmin({ name, email, password });
          setMessage(result.message);
          setAdminRequestSent(true);
        } else {
          signedIn(await authApi.login({ email, password }));
        }
      } else if (demoMode) {
        signedIn(await authApi.demoLogin({ email, password }));
      } else if (step === "code") {
        signedIn(await authApi.verifyCode({ email, code }));
      } else {
        const request = register ? { fullName: name, studentId, email } : { email };
        const result = await authApi.requestCode(request);
        setStep("code");
        setMessage(result.message);
      }
    } catch (problem) {
      showError(problem);
    } finally {
      setLoading(false);
    }
  }

  // This function switches the registration or login role and resets the form step.
  function changeRole(nextRole) {
    setRole(nextRole);
    setStep("details");
    setDemoMode(false);
    setError("");
    setMessage(nextRole === "admin" && adminRequestSent ? "Admin verification request already submitted." : "");
  }

  // This function switches between normal student codes and demo login.
  function useDemoLogin() {
    setDemoMode(!demoMode);
    setStep("details");
    setError("");
    setMessage("");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-4 py-10">
      <form onSubmit={submit} className="w-full rounded-3xl border border-kd-line bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold">CampusConnect</h1>
        <p className="mb-5 mt-1 text-sm text-kd-mute">
          {register ? "Create an account" : "Sign in to your account"}
        </p>

        {(register || mode === "login") && (
          <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-neutral-100 p-1">
            {["student", "admin"].map((item) => (
              <button
                type="button"
                key={item}
                onClick={() => changeRole(item)}
                className={`min-h-10 rounded-lg font-semibold ${role === item ? "bg-white text-kd-green-deep shadow-sm" : "text-kd-mute"}`}
              >
                {item === "student" ? "Student" : "Admin"}
              </button>
            ))}
          </div>
        )}

        {register && role === "student" && step === "details" && (
          <>
            <label className="mt-3 block text-sm font-medium">
              Full name
              <input className={field} value={name} onChange={(event) => setName(event.target.value)} required />
            </label>
            <label className="mt-3 block text-sm font-medium">
              Student ID (8 digits)
              <input className={field} value={studentId} onChange={(event) => setStudentId(event.target.value)} maxLength={8} pattern="\d{8}" required />
            </label>
          </>
        )}

        {role === "admin" && register && (
          <>
            <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
              Admin accounts are restricted. Access can only be approved by administrator.
            </p>
            <label className="mt-3 block text-sm font-medium">
              Full name
              <input className={field} value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" required />
            </label>
            <label className="mt-3 block text-sm font-medium">
              Admin email
              <input className={field} type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Admin email address" required />
            </label>
            <label className="mt-3 block text-sm font-medium">
              Password
              <input className={field} type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            </label>
          </>
        )}

        {role === "student" && (demoMode || step === "details") && (
          <label className="mt-3 block text-sm font-medium">
            BRACU student email
            <input
              className={field}
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={step === "code"}
              placeholder="you@example.com"
              required
            />
          </label>
        )}

        {role === "student" && step === "code" && !demoMode && (
          <label className="mt-3 block text-sm font-medium">
            6-digit email code
            <input className={field} value={code} onChange={(event) => setCode(event.target.value)} inputMode="numeric" pattern="\d{6}" maxLength={6} required />
          </label>
        )}

        {role === "admin" && !register && (
          <label className="mt-3 block text-sm font-medium">
            Email
            <input className={field} type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </label>
        )}

        {((role === "admin" && !register) || demoMode) && (
          <label className="mt-3 block text-sm font-medium">
            Password
            <input className={field} type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          </label>
        )}

        {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {message && <p role="status" className="mt-3 rounded-xl bg-green-50 p-3 text-sm text-kd-green-deep">{message}</p>}
        <button disabled={loading || (register && role === "admin" && adminRequestSent)} className="mt-5 min-h-12 w-full rounded-full bg-kd-green-deep font-semibold text-white disabled:opacity-60" type="submit">
          {loading ? "Please wait..." : register && role === "admin" && adminRequestSent ? "Request already sent" : register && role === "admin" ? "Request admin verification" : role === "admin" || demoMode ? "Login" : step === "code" ? "Verify code" : register ? "Send registration code" : "Send login code"}
        </button>

        {role === "student" && step === "code" && !demoMode && (
          <button type="button" className="mt-3 min-h-10 w-full text-sm font-semibold text-kd-green-deep" onClick={() => setStep("details")}>
            Change email or request another code
          </button>
        )}
        {!register && role === "student" && (
          <button type="button" className="mt-3 min-h-10 w-full text-sm text-kd-mute" onClick={useDemoLogin}>
            {demoMode ? "Use email verification code instead" : "Use demo fallback login"}
          </button>
        )}
        <p className="mt-4 text-center text-sm">
          {register ? "Already registered?" : "New here?"}
          <a className="ml-1 font-semibold text-kd-green-deep" href={register ? "/login" : "/register"}>
            {register ? "Login" : "Register"}
          </a>
        </p>
      </form>
    </main>
  );
}
