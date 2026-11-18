import React, { useState } from 'react';

// Password field with a Show/Hide button so people can check what they typed.
export default function PasswordInput({ value, onChange, autoComplete, minLength, required = true, id }) {
  const [shown, setShown] = useState(false);
  return (
    <span className="pwfield">
      <input
        id={id}
        type={shown ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        minLength={minLength}
        required={required}
      />
      <button type="button" className="pwtoggle" onClick={() => setShown(!shown)} aria-pressed={shown} aria-label={shown ? 'Hide password' : 'Show password'}>
        {shown ? 'Hide' : 'Show'}
      </button>
    </span>
  );
}
