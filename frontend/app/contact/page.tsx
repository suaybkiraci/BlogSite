"use client";
import { useState } from "react";
import { Send } from "lucide-react";
import toast from "react-hot-toast";
import { contactAPI } from "@/lib/api";
import { Field, PageHeader } from "@/components/ui";

const EMAIL = "msuaybkiraci@gmail.com";

export default function ContactPage() {
  const [formData, setFormData] = useState({ name: "", email: "", message: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await contactAPI.send(formData);
      toast.success("Message sent! I will get back to you soon.");
      setFormData({ name: "", email: "", message: "" });
    } catch {
      toast.error("Message could not be sent. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-24 pt-16 sm:px-6 lg:px-10 md:pt-18">
      <PageHeader
        prompt="mail --to suayb"
        title="Get in touch"
        description="Questions about AI, a project idea or just want to say hi? Send a message and I’ll get back to you."
      />

      <div className="flex flex-wrap gap-x-16 gap-y-12">
        <form onSubmit={handleSubmit} className="card flex min-w-0 flex-[999_1_520px] flex-col gap-5 p-6 sm:p-8">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="contact-name" label="name">
              <input
                id="contact-name"
                type="text"
                required
                autoComplete="name"
                className="text-field"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </Field>
            <Field id="contact-email" label="email">
              <input
                id="contact-email"
                type="email"
                required
                autoComplete="email"
                className="text-field"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </Field>
          </div>
          <Field id="contact-message" label="message">
            <textarea
              id="contact-message"
              required
              rows={7}
              className="text-field resize-y"
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
            />
          </Field>
          <button type="submit" disabled={isSubmitting} className="btn-primary self-start">
            <Send size={16} /> {isSubmitting ? "sending…" : "send message"}
          </button>
        </form>

        <aside className="flex min-w-0 flex-[1_1_280px] flex-col gap-10">
          <div>
            <h2 className="mb-3 font-mono text-[13px] text-muted-foreground">direct</h2>
            <a
              href={`mailto:${EMAIL}`}
              className="break-all font-mono text-lg text-foreground transition hover:text-primary"
            >
              {EMAIL}
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}
