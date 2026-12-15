import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink } from 'lucide-react'
import { useStore } from '../../store/StoreContext.jsx'
import { useToast } from '../../store/ToastContext.jsx'
import { Panel, Tabs } from '../../components/admin.jsx'
import { Button, Field, Input, Textarea } from '../../components/ui.jsx'
import { PAGE_TITLES, defaultPageText, pageText } from '../../lib/pages.js'

const CONTACT_FIELDS = [['phone', 'Phone'], ['whatsapp', 'WhatsApp number'], ['email', 'Email'], ['hours', 'Working hours'], ['address', 'Business address']]

export default function HelpPages() {
  const [page, setPage] = useState('shipping')
  return (
    <div className="animate-fade-up space-y-4">
      <Tabs tabs={Object.entries(PAGE_TITLES)} value={page} onChange={setPage} />
      <Editor key={page} page={page} />
    </div>
  )
}

function Editor({ page }) {
  const { db, saveSettings } = useStore()
  const { toast } = useToast()
  const [text, setText] = useState(() => pageText(page, db.settings))
  const [contact, setContact] = useState(() => Object.fromEntries(CONTACT_FIELDS.map(([k]) => [k, db.settings.store[k] || ''])))
  const custom = Boolean(db.settings.pages?.[page])

  const save = (e) => {
    e.preventDefault()
    // Unchanged automatic text is not stored, so it keeps following the settings.
    saveSettings('pages', { [page]: text.trim() === defaultPageText(page, db.settings) ? '' : text.trim() })
    if (page === 'contact') saveSettings('store', contact)
    toast(`${PAGE_TITLES[page]} saved`)
  }
  const reset = () => {
    saveSettings('pages', { [page]: '' })
    setText(defaultPageText(page, db.settings))
    toast('Original text restored')
  }

  return (
    <Panel title={PAGE_TITLES[page]} action={<Link to={`/info/${page}`} target="_blank" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600">View page <ExternalLink size={14} /></Link>}>
      <form className="space-y-4" onSubmit={save}>
        <Field label={page === 'contact' ? 'Introduction' : 'Page text'} hint="Each new line becomes a new paragraph.">
          <Textarea rows={page === 'contact' ? 3 : 10} maxLength={5000} value={text} onChange={(e) => setText(e.target.value)} />
        </Field>
        {page === 'contact' && (
          <div className="grid gap-4 sm:grid-cols-2">
            {CONTACT_FIELDS.map(([k, label]) => (
              <Field key={k} label={label} className={k === 'address' ? 'sm:col-span-2' : ''}>
                <Input value={contact[k]} onChange={(e) => setContact({ ...contact, [k]: e.target.value })} />
              </Field>
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit">Save</Button>
          <Button variant="outline" disabled={!custom} onClick={reset}>Restore original text</Button>
        </div>
      </form>
    </Panel>
  )
}
