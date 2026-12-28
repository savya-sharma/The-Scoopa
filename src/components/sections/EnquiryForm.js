"use client";

// The enquiry form: floating labels, enquiry-type pills, inline validation
// (on submit, then live once a field has been touched), and honest states:
//   idle → sending → success | error | notConfigured
// It posts to /api/enquiry (app/api/enquiry/route.js). Values survive an
// error so nothing has to be retyped.
import { useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { EASE, prefersReducedMotion } from "@/lib/motion";
import { validateEnquiry } from "@/lib/enquiry";
import Magnetic from "@/components/ui/Magnetic";
import { ArrowRight, Check } from "@/components/ui/Icons";
import { enquiry } from "@/data/content";

const EMPTY = { name: "", email: "", company: "", type: "", message: "", website: "" };

export default function EnquiryForm() {
  const copy = enquiry.form;
  const [values, setValues] = useState(EMPTY);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [status, setStatus] = useState("idle");
  const formRef = useRef(null);
  const panelRef = useRef(null);

  const errors = validateEnquiry(values);
  const show = (f) => (submitted || touched[f]) && errors[f];

  const set = (f) => (e) => setValues((v) => ({ ...v, [f]: e.target.value }));
  const blur = (f) => () => setTouched((t) => ({ ...t, [f]: true }));

  const showPanel = (next) => {
    setStatus(next);
    requestAnimationFrame(() => {
      const p = panelRef.current;
      if (!p) return;
      p.focus();
      if (!prefersReducedMotion()) gsap.from(p.children, { y: 30, autoAlpha: 0, duration: 0.7, stagger: 0.08, ease: EASE.text });
    });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length) {
      // focus the first field with a problem
      const first = ["name", "email", "type", "message"].find((f) => errors[f]);
      formRef.current.querySelector(first === "type" ? 'input[name="type"]' : `[name="${first}"]`)?.focus();
      // a little shake once React has marked the fields
      requestAnimationFrame(() => {
        const bad = formRef.current?.querySelectorAll(".has-error");
        if (bad?.length && !prefersReducedMotion()) gsap.fromTo(bad, { x: -8 }, { x: 0, duration: 0.5, ease: "elastic.out(1, 0.3)" });
      });
      return;
    }
    setStatus("sending");
    try {
      const res = await fetch("/api/enquiry", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(values) });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setValues(EMPTY);
        setTouched({});
        setSubmitted(false);
        showPanel("success");
      } else if (data.error === "not_configured") showPanel("notConfigured");
      else showPanel("error");
    } catch {
      showPanel("error");
    }
  };

  const back = () => {
    setStatus("idle");
    requestAnimationFrame(() => formRef.current?.querySelector("button[type=submit]")?.focus());
  };

  if (status === "success" || status === "error" || status === "notConfigured") {
    const msg = copy[status];
    return (
      <div ref={panelRef} className={`enquiry-panel enquiry-panel--${status}`} tabIndex={-1} role={status === "success" ? "status" : "alert"}>
        <span className="enquiry-panel__icon" aria-hidden="true">
          {status === "success" ? <Check /> : "!"}
        </span>
        <h3 className="enquiry-panel__title t-h2">{msg.title}</h3>
        <p className="enquiry-panel__text t-lead">{msg.text}</p>
        {status !== "success" && (
          <button type="button" className="btn" onClick={back}>
            <span className="btn__label">{msg.retry}</span>
          </button>
        )}
      </div>
    );
  }

  const sending = status === "sending";
  const field = (name, { type = "text", autoComplete, optional, textarea } = {}) => {
    const f = copy.fields[name];
    const id = `enq-${name}`;
    const err = show(name);
    const Tag = textarea ? "textarea" : "input";
    return (
      <div className={`field${err ? " has-error" : ""}${textarea ? " field--area" : ""}`}>
        <Tag
          id={id}
          name={name}
          type={textarea ? undefined : type}
          className="field__input"
          value={values[name]}
          onChange={set(name)}
          onBlur={blur(name)}
          autoComplete={autoComplete}
          placeholder=" "
          required={!optional}
          aria-required={!optional}
          aria-invalid={err ? true : undefined}
          aria-describedby={err ? `${id}-err` : undefined}
          rows={textarea ? 5 : undefined}
          data-lenis-prevent={textarea ? "" : undefined}
          disabled={sending}
        />
        <label htmlFor={id} className="field__label">
          {f.label}
          {optional ? <span className="field__optional"> ({f.optional})</span> : <span aria-hidden="true"> *</span>}
        </label>
        <span className="field__line" aria-hidden="true" />
        {err && (
          <p id={`${id}-err`} className="field__error">
            {f.error}
          </p>
        )}
      </div>
    );
  };

  return (
    <form ref={formRef} className="enquiry-form" onSubmit={onSubmit} noValidate aria-busy={sending}>
      <fieldset className="enquiry-form__set" disabled={sending}>
        <legend className="sr-only">{copy.legend}</legend>
        <div className="enquiry-form__row">
          {field("name", { autoComplete: "name" })}
          {field("email", { type: "email", autoComplete: "email" })}
        </div>
        {field("company", { autoComplete: "organization", optional: true })}

        <fieldset className={`choice${show("type") ? " has-error" : ""}`} aria-describedby={show("type") ? "enq-type-err" : undefined}>
          <legend className="choice__legend">
            {copy.fields.type.label} <span aria-hidden="true">*</span>
          </legend>
          <div className="choice__options">
            {copy.types.map((t, i) => (
              <label key={t} className="choice__pill">
                <input type="radio" name="type" value={t} checked={values.type === t} onChange={set("type")} onBlur={blur("type")} required={i === 0} />
                <span>{t}</span>
              </label>
            ))}
          </div>
          {show("type") && (
            <p id="enq-type-err" className="field__error">
              {copy.fields.type.error}
            </p>
          )}
        </fieldset>

        {field("message", { textarea: true })}

        {/* a field people never see: bots fill it in and are ignored */}
        <div className="enquiry-form__trap" aria-hidden="true">
          <label htmlFor="enq-website">Website</label>
          <input id="enq-website" name="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={set("website")} />
        </div>

        <div className="enquiry-form__foot">
          <Magnetic>
            <button type="submit" className={`btn enquiry-form__submit${sending ? " is-sending" : ""}`} aria-disabled={sending}>
              <span className="btn__label">{sending ? copy.sending : copy.submit}</span>
              {sending ? <span className="scoop-spinner" aria-hidden="true" /> : <ArrowRight className="btn__icon" />}
            </button>
          </Magnetic>
          <p className="enquiry-form__privacy">{copy.privacy}</p>
        </div>
      </fieldset>
    </form>
  );
}
