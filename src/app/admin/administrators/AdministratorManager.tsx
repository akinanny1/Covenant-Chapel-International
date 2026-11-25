
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  inviteAdministrator,
  updateAdministratorStatus,
} from "./actions";

type Administrator = {
  id: string;
  user_id: string;
  full_name: string;
  role: string;
  state_id: string | null;
  lga_id: string | null;
  programme_id: string | null;
  active: boolean;
  created_at: string;
};

type State = {
  id: string;
  name: string;
};

type Lga = {
  id: string;
  name: string;
  state_id: string;
};

type Programme = {
  id: string;
  title: string;
};

type Props = {
  administrators: Administrator[];
  states: State[];
  lgas: Lga[];
  programmes: Programme[];
  currentAdminUserId: string;
};

const roleLabels: Record<string, string> = {
  super_admin: "Super Administrator",
  national_admin: "National Administrator",
  state_coordinator: "State Coordinator",
  lga_coordinator: "LGA Coordinator",
  programme_manager: "Programme Manager",
};

export default function AdministratorManager({
  administrators,
  states,
  lgas,
  programmes,
  currentAdminUserId,
}: Props) {
  const router = useRouter();

  const [role, setRole] = useState("national_admin");
  const [selectedState, setSelectedState] = useState("");
  const [isPending, startTransition] = useTransition();

  const [accountList, setAccountList] = useState(administrators);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [message, setMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  const filteredLgas = lgas.filter(
    (lga) => lga.state_id === selectedState
  );

  function handleInvitation(formData: FormData) {
    setMessage("");
    setIsSuccess(false);

    startTransition(async () => {
      const result = await inviteAdministrator(formData);

      setMessage(result.message);
      setIsSuccess(result.success);

      if (result.success) {
        const form = document.getElementById(
          "administrator-invitation-form"
        ) as HTMLFormElement | null;

        form?.reset();
        setRole("national_admin");
        setSelectedState("");

        router.refresh();
      }
    });
  }

  async function handleStatusChange(administrator: Administrator) {
    const nextStatus = !administrator.active;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        nextStatus ? "activate" : "deactivate"
      } ${administrator.full_name}?`
    );

    if (!confirmed) return;

    setUpdatingId(administrator.id);
    setMessage("");

    const result = await updateAdministratorStatus(
      administrator.id,
      nextStatus
    );

    setUpdatingId(null);
    setMessage(result.message);
    setIsSuccess(result.success);

    if (result.success) {
      setAccountList((current) =>
        current.map((item) =>
          item.id === administrator.id
            ? { ...item, active: nextStatus }
            : item
        )
      );
    }
  }

  return (
    <div className="space-y-10">
      {/* INVITATION FORM */}
      <section className="rounded-2xl border border-slate-800 bg-[#1C1420] p-6 sm:p-8">
        <div className="mb-7">
          <h2 className="text-xl font-bold">
            Invite New Administrator
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-400">
            Enter the administrator's details and select the level of
            access they should receive. An invitation email will be sent
            to their address.
          </p>
        </div>

        <form
          id="administrator-invitation-form"
          action={handleInvitation}
          className="grid gap-5 md:grid-cols-2"
        >
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Full Name
            </label>

            <input
              type="text"
              name="full_name"
              required
              maxLength={120}
              placeholder="Enter administrator's full name"
              className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-sm text-white outline-none transition focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Email Address
            </label>

            <input
              type="email"
              name="email"
              required
              placeholder="admin@example.com"
              className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-sm text-white outline-none transition focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Administrator Role
            </label>

            <select
              name="role"
              value={role}
              onChange={(event) => {
                setRole(event.target.value);
                setSelectedState("");
              }}
              className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
            >
              <option value="national_admin">
                National Administrator
              </option>

              <option value="super_admin">
                Super Administrator
              </option>

              <option value="state_coordinator">
                State Coordinator
              </option>

              <option value="lga_coordinator">
                LGA Coordinator
              </option>

              <option value="programme_manager">
                Programme Manager
              </option>
            </select>
          </div>

          {role === "state_coordinator" && (
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Assigned State
              </label>

              <select
                name="state_id"
                required
                defaultValue=""
                className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
              >
                <option value="">Select a state</option>

                {states.map((state) => (
                  <option key={state.id} value={state.id}>
                    {state.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {role === "lga_coordinator" && (
            <>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Select State
                </label>

                <select
                  value={selectedState}
                  required
                  onChange={(event) =>
                    setSelectedState(event.target.value)
                  }
                  className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
                >
                  <option value="">Select a state first</option>

                  {states.map((state) => (
                    <option key={state.id} value={state.id}>
                      {state.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Assigned LGA
                </label>

                <select
                  name="lga_id"
                  required
                  disabled={!selectedState}
                  defaultValue=""
                  className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-sm text-white outline-none focus:border-blue-500 disabled:opacity-40"
                >
                  <option value="">Select an LGA</option>

                  {filteredLgas.map((lga) => (
                    <option key={lga.id} value={lga.id}>
                      {lga.name}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {role === "programme_manager" && (
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Assigned Programme
              </label>

              <select
                name="programme_id"
                required
                defaultValue=""
                className="w-full rounded-xl border border-slate-700 bg-[#100B12] px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
              >
                <option value="">Select a programme</option>

                {programmes.map((programme) => (
                  <option key={programme.id} value={programme.id}>
                    {programme.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {role === "super_admin" && (
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm leading-6 text-amber-300 md:col-span-2">
              Super administrators have full administrative privileges.
              Only assign this role to trusted personnel.
            </div>
          )}

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={isPending}
              className="rounded-xl bg-[#D5B56A] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#E8CC8B] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPending
                ? "Sending Invitation..."
                : "Invite Administrator"}
            </button>
          </div>

          {message && (
            <div
              role="status"
              className={`rounded-xl border p-4 text-sm md:col-span-2 ${
                isSuccess
                  ? "border-green-500/30 bg-green-500/10 text-green-300"
                  : "border-red-500/30 bg-red-500/10 text-red-300"
              }`}
            >
              {message}
            </div>
          )}
        </form>
      </section>

      {/* ADMINISTRATOR LIST */}
      <section className="rounded-2xl border border-slate-800 bg-[#1C1420] p-6 sm:p-8">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">
              Existing Administrators
            </h2>

            <p className="mt-2 text-sm text-slate-400">
  Administrator accounts currently registered in Covenant Chapel International (CCI).
</p>
          </div>

          <span className="rounded-full border border-slate-700 bg-[#100B12] px-4 py-2 text-xs font-semibold text-slate-300">
            {accountList.length} Accounts
          </span>
        </div>

        {accountList.length === 0 ? (
          <p className="rounded-xl border border-slate-800 bg-[#100B12] p-6 text-center text-sm text-slate-400">
            No administrator accounts found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-700 text-xs uppercase tracking-wide text-slate-400">
                  <th className="px-4 py-4">Administrator</th>
                  <th className="px-4 py-4">Role</th>
                  <th className="px-4 py-4">Assignment</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="px-4 py-4">Created</th>
                </tr>
              </thead>

              <tbody>
                {accountList.map((administrator) => {
                  const state = states.find(
                    (item) => item.id === administrator.state_id
                  );

                  const lga = lgas.find(
                    (item) => item.id === administrator.lga_id
                  );

                  const programme = programmes.find(
                    (item) => item.id === administrator.programme_id
                  );

                  const assignment =
                    state?.name ??
                    lga?.name ??
                    programme?.title ??
                    "National Access";

                  const isOwnAccount =
                    administrator.user_id === currentAdminUserId;

                  return (
                    <tr
                      key={administrator.id}
                      className="border-b border-slate-800 last:border-0"
                    >
                      <td className="px-4 py-5">
                        <p className="font-semibold text-white">
                          {administrator.full_name}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {administrator.user_id}
                        </p>

                        {isOwnAccount && (
                          <span className="mt-2 inline-block text-xs text-[#D5B56A]">
                            Your account
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-5 text-slate-300">
                        {roleLabels[administrator.role] ??
                          administrator.role}
                      </td>

                      <td className="px-4 py-5 text-slate-300">
                        {assignment}
                      </td>

                      <td className="px-4 py-5">
                        <div className="flex flex-col items-start gap-3">
                          {administrator.active ? (
                            <span className="rounded-full bg-green-500/10 px-3 py-1 text-xs font-semibold text-green-400">
                              Active
                            </span>
                          ) : (
                            <span className="rounded-full bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-400">
                              Inactive
                            </span>
                          )}

                          <button
                            type="button"
                            disabled={
                              isOwnAccount ||
                              updatingId === administrator.id
                            }
                            onClick={() =>
                              handleStatusChange(administrator)
                            }
                            className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-blue-500 hover:text-[#D5B56A] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {updatingId === administrator.id
                              ? "Updating..."
                              : administrator.active
                                ? "Deactivate"
                                : "Activate"}
                          </button>
                        </div>
                      </td>

                      <td className="px-4 py-5 text-xs text-slate-400">
                        {new Date(
                          administrator.created_at
                        ).toLocaleDateString("en-NG")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
