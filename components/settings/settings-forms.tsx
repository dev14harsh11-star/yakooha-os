"use client";

import { useActionState, useEffect, useRef } from "react";
import { updateProfile, changePassword } from "@/lib/actions/account";
import { Button, Input, Label } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { initialActionState } from "@/lib/types";

export function ProfileForm({
  defaults,
}: {
  defaults: { name: string; title: string; phone: string; email: string };
}) {
  const [state, formAction, pending] = useActionState(updateProfile, initialActionState);
  const { toast } = useToast();

  useEffect(() => {
    if (state.ok) toast(state.message ?? "Profile saved");
  }, [state, toast]);

  return (
    <form action={formAction} className="max-w-md space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="pf-email">Email</Label>
        <Input id="pf-email" value={defaults.email} disabled className="text-ink-3" />
        <p className="eyebrow">Login email is fixed for the three partner accounts.</p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="pf-name">Name</Label>
        <Input id="pf-name" name="name" defaultValue={defaults.name} required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="pf-title">Title</Label>
        <Input id="pf-title" name="title" defaultValue={defaults.title} placeholder="Co-founder · SEO & Content" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="pf-phone">Phone</Label>
        <Input id="pf-phone" name="phone" defaultValue={defaults.phone} placeholder="+91 …" />
        <p className="eyebrow">Used for SMS / WhatsApp task reminders.</p>
      </div>
      {state.error && <p className="text-sm text-danger">{state.error}</p>}
      <Button size="sm" disabled={pending}>
        {pending ? "Saving…" : "Save profile"}
      </Button>
    </form>
  );
}

export function PasswordForm() {
  const [state, formAction, pending] = useActionState(changePassword, initialActionState);
  const formRef = useRef<HTMLFormElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (state.ok) {
      toast(state.message ?? "Password changed");
      formRef.current?.reset();
    }
  }, [state, toast]);

  return (
    <form ref={formRef} action={formAction} className="max-w-md space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="pw-current">Current password</Label>
        <Input id="pw-current" name="current" type="password" autoComplete="current-password" required />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="pw-next">New password</Label>
          <Input id="pw-next" name="next" type="password" autoComplete="new-password" required minLength={10} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pw-confirm">Confirm</Label>
          <Input id="pw-confirm" name="confirm" type="password" autoComplete="new-password" required minLength={10} />
        </div>
      </div>
      <p className="eyebrow">At least 10 characters.</p>
      {state.error && <p className="text-sm text-danger">{state.error}</p>}
      <Button size="sm" disabled={pending}>
        {pending ? "Changing…" : "Change password"}
      </Button>
    </form>
  );
}
