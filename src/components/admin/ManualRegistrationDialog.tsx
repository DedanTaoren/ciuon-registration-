import { useState } from "react";
import { toast } from "sonner";
import { createDirectRegistration } from "@/lib/registration";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UserPlus } from "lucide-react";

type ManualRegistrationProps = {
  eventId: string;
  onSuccess?: () => void;
};

export function ManualRegistrationDialog({ eventId, onSuccess }: ManualRegistrationProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    institution: "",
    specialization: "",
    category: "student",
    attendance_mode: "onsite",
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    // Validation
    if (!formData.first_name.trim() || !formData.last_name.trim() || !formData.email.trim()) {
      toast.error("First name, last name, and email are required");
      return;
    }

    setLoading(true);
    try {
      const code = `CI-${Math.random().toString(36).substring(2, 11).toUpperCase()}`;

      await createDirectRegistration({
        event_id: eventId,
        reg_code: code,
        title: formData.title,
        first_name: formData.first_name,
        last_name: formData.last_name,
        email: formData.email,
        phone: formData.phone,
        institution: formData.institution,
        specialization: formData.specialization,
        category: formData.category,
        attendance_mode: formData.attendance_mode,
      });

      toast.success(`✓ Registered ${formData.first_name} ${formData.last_name} (${code})`);
      
      // Reset form
      setFormData({
        title: "",
        first_name: "",
        last_name: "",
        email: "",
        phone: "",
        institution: "",
        specialization: "",
        category: "student",
        attendance_mode: "onsite",
      });
      setOpen(false);
      onSuccess?.();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to register attendee";
      toast.error(message);
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="secondary">
          <UserPlus className="mr-2 h-4 w-4" /> Register Manually
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="max-w-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle>Register Attendee Manually</AlertDialogTitle>
          <AlertDialogDescription>
            Add a new attendee directly to the event without online registration.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium">Title (Mr, Ms, Dr, etc)</label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Dr"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">First Name *</label>
              <Input
                required
                value={formData.first_name}
                onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                placeholder="John"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Last Name *</label>
              <Input
                required
                value={formData.last_name}
                onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                placeholder="Doe"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Email *</label>
              <Input
                required
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="john@example.com"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Phone</label>
              <Input
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+1 234 567 8900"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Institution</label>
              <Input
                value={formData.institution}
                onChange={(e) => setFormData({ ...formData, institution: e.target.value })}
                placeholder="University of Nairobi"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Specialization</label>
              <Input
                value={formData.specialization}
                onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                placeholder="Computer Science"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="student">Student</option>
                <option value="staff">Staff</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium">Attendance Mode</label>
              <select
                value={formData.attendance_mode}
                onChange={(e) => setFormData({ ...formData, attendance_mode: e.target.value })}
                className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="onsite">On-site</option>
                <option value="hybrid">Hybrid</option>
                <option value="online">Online</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction type="submit" disabled={loading}>
              {loading ? "Registering…" : "Register Attendee"}
            </AlertDialogAction>
          </div>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
