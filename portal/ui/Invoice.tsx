import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { rupees } from './api'

const day = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })

/** What an invoice is now, from the charge it was made for. */
export const invoiceState = (inv: any, charges: any[]) => {
  const c = charges.find((x) => x.id === inv.charge_id)
  return inv.cancelled_on ? 'Cancelled' : c?.status === 'paid' ? 'Paid' : 'Not paid'
}

/** A page on its own, which prints or saves as a PDF. */
export function PrintSheet({ title, onClose, closeWord = 'Close', children }: { title: string; onClose: () => void; closeWord?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!, was = document.title
    d.showModal()
    document.title = title // the name a saved PDF gets
    return () => { document.title = was; d.close() }
  }, [])
  return createPortal(
    <dialog ref={ref} className="inv" aria-label={title} onCancel={(e) => { e.preventDefault(); onClose() }}>
      <div className="inv-bar">
        <button type="button" className="b b-main" onClick={() => print()}>Print or save as PDF</button>
        <button type="button" className="b b-quiet" onClick={onClose}>{closeWord}</button>
      </div>
      <article className="inv-page">{children}</article>
    </dialog>,
    document.body,
  )
}

/** An invoice, or its receipt once paid, on one sheet that prints or saves as a PDF. */
export function InvoiceSheet({ inv, charge, receipt, onClose }: { inv: any; charge?: any; receipt?: boolean; onClose: () => void }) {
  const { from, to, label, detail, qty, amount_paise, due_on } = inv.data
  const paid = !inv.cancelled_on && charge?.status === 'paid'
  const kind = receipt && paid ? 'Receipt' : 'Invoice'
  return (
    <PrintSheet title={`${kind} ${inv.number.replace('/', '-')}`} onClose={onClose}>
        <header>
          <div><h2>{kind}</h2><p>No. {inv.number}<br />{day(inv.issued_on)}</p></div>
          <p className={`inv-stamp${paid ? ' is-paid' : ''}`}>{inv.cancelled_on ? 'Cancelled' : paid ? 'Paid' : 'Not paid'}</p>
        </header>
        <div className="inv-who">
          <section><h3>From</h3><p><strong>{from.name}</strong>{[from.address, from.phone, from.email, from.pan && `PAN ${from.pan}`].filter(Boolean).map((x) => <span key={x}>{x}</span>)}</p></section>
          <section><h3>To</h3><p><strong>{to.name}</strong>{to.address && <span>{to.address}</span>}</p></section>
        </div>
        <table>
          <thead><tr><th>Work</th><th className="n">Qty</th><th className="n">Amount</th></tr></thead>
          <tbody><tr><td>{label}{detail && <small>{detail}</small>}</td><td className="n">{qty}</td><td className="n">{rupees(amount_paise)}</td></tr></tbody>
          <tfoot><tr><th colSpan={2}>{kind === 'Receipt' ? 'Total received' : 'Total'}</th><td className="n">{rupees(amount_paise)}</td></tr></tfoot>
        </table>
        {inv.cancelled_on && <p>Cancelled on {day(inv.cancelled_on)}. {inv.cancel_reason}</p>}
        {inv.replaces && <p>Replaces invoice {inv.replaces}.</p>}
        {paid && charge.paid_on && <p>Received on {day(charge.paid_on)}. Thank you.</p>}
        {!paid && !inv.cancelled_on && <>
          {due_on && <p><strong>Please pay by {day(due_on)}.</strong></p>}
          {from.pay_to && <section><h3>How to pay</h3><p className="lines">{from.pay_to}</p></section>}
        </>}
    </PrintSheet>
  )
}

/** The buttons that open one invoice and, once paid, its receipt. */
export function InvoiceButtons({ inv, charges }: { inv: any; charges: any[] }) {
  const [shown, setShown] = useState<'invoice' | 'receipt' | null>(null)
  return (
    <>
      <button type="button" className="b b-quiet" onClick={() => setShown('invoice')}>Open invoice</button>
      {invoiceState(inv, charges) === 'Paid' && <button type="button" className="b b-quiet" onClick={() => setShown('receipt')}>Receipt</button>}
      {shown && <InvoiceSheet inv={inv} charge={charges.find((c) => c.id === inv.charge_id)} receipt={shown === 'receipt'} onClose={() => setShown(null)} />}
    </>
  )
}
