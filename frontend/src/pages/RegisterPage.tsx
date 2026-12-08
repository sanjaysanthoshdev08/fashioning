import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../auth/auth-context'
import { AuthCard, FormAlert, SubmitButton, TextField } from '../components/Form'
import { ApiError } from '../lib/api'

type Field = 'displayName' | 'email' | 'password'
type Errors = Partial<Record<Field, string>>

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState<Record<Field, string>>({ displayName: '', email: '', password: '' })
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const set = (field: Field) => (e: ChangeEvent<HTMLInputElement>) =>
    setValues((v) => ({ ...v, [field]: e.target.value }))

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const found = validate(values)
    setErrors(found)
    setFormError(null)
    if (Object.keys(found).length > 0) return

    setBusy(true)
    try {
      await register({ displayName: values.displayName.trim(), email: values.email.trim(), password: values.password })
      navigate('/dashboard', { replace: true })
    } catch (error) {
      if (error instanceof ApiError) {
        // Show the server's per-field messages next to the matching inputs.
        const serverErrors: Errors = {}
        for (const fe of error.fieldErrors) serverErrors[fe.field as Field] = fe.message
        setErrors(serverErrors)
        setFormError(error.fieldErrors.length ? null : error.message)
      } else {
        setFormError('Could not reach the server. Please try again.')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthCard title="Create account" subtitle="Join Fashioning in a few seconds.">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && <FormAlert>{formError}</FormAlert>}
        <TextField label="Name" name="displayName" autoComplete="name" value={values.displayName} onChange={set('displayName')} error={errors.displayName} />
        <TextField label="Email" name="email" type="email" autoComplete="email" value={values.email} onChange={set('email')} error={errors.email} />
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          value={values.password}
          onChange={set('password')}
          error={errors.password}
        />
        <SubmitButton busy={busy}>{busy ? 'Creating account…' : 'Create account'}</SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-zinc-500">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-zinc-900 underline underline-offset-4">
          Log in
        </Link>
      </p>
    </AuthCard>
  )
}

function validate(values: Record<Field, string>): Errors {
  const errors: Errors = {}
  if (!values.displayName.trim()) errors.displayName = 'Name is required.'
  else if (values.displayName.trim().length > 100) errors.displayName = 'Name must be at most 100 characters.'
  if (!values.email.trim()) errors.email = 'Email is required.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) errors.email = 'Enter a valid email address.'
  if (values.password.length < 8 || values.password.length > 72) errors.password = 'Password must be 8 to 72 characters.'
  return errors
}
