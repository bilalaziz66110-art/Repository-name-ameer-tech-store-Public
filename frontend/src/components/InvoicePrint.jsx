import { useSettings } from '../context/SettingsContext';

export default function InvoicePrint({ sale, onClose }) {
  const { settings, fmt } = useSettings();
  if (!sale) return null;

  const handlePrint = () => {
    window.print();
  };

  const net =
    (sale.total_amount || 0) -
    (sale.discount || 0) +
    (sale.delivery_charges || 0);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal modal-lg"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 680 }}
      >
        <div className="modal-header no-print">
          <span className="modal-title">Invoice Preview</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-primary" onClick={handlePrint}>
              🖨 Print Invoice
            </button>
            <button className="btn btn-outline" onClick={onClose}>
              Close
            </button>
          </div>
        </div>

        <div
          id="invoice-content"
          style={{
            padding: '32px',
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            background: '#ffffff',
            color: '#111827',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginBottom: 28,
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 22,
                  fontWeight: 800,
                  color: '#111827',
                  marginBottom: 4,
                }}
              >
                {settings.shop_name}
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: '#6B7280',
                  lineHeight: 1.8,
                }}
              >
                {settings.address && <div>{settings.address}</div>}
                {settings.phone && <div>Tel: {settings.phone}</div>}
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 900,
                  color: '#2563EB',
                  letterSpacing: '-1px',
                }}
              >
                INVOICE
              </div>
              <div
                style={{
                  fontSize: 13,
                  color: '#6B7280',
                  marginTop: 4,
                }}
              >
                <div>
                  <strong>#{sale.invoice_number}</strong>
                </div>
                <div>Date: {sale.sale_date}</div>
              </div>
            </div>
          </div>

          <div
            style={{
              height: 2,
              background: 'linear-gradient(90deg, #2563EB, #10B981)',
              borderRadius: 2,
              marginBottom: 24,
            }}
          />

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 24,
              marginBottom: 24,
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  color: '#9CA3AF',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  marginBottom: 8,
                }}
              >
                Bill To
              </div>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: 14,
                  marginBottom: 2,
                }}
              >
                {sale.customer_name ||
                  (sale.customer_type === 'walk-in'
                    ? 'Walk-in Customer'
                    : 'Customer')}
              </div>
              {sale.customer_phone && (
                <div style={{ fontSize: 13, color: '#6B7280' }}>
                  {sale.customer_phone}
                </div>
              )}
              {sale.customer_address && (
                <div style={{ fontSize: 13, color: '#6B7280' }}>
                  {sale.customer_address}
                </div>
              )}
              {sale.courier_notes && (
                <div
                  style={{
                    fontSize: 12,
                    color: '#6B7280',
                    marginTop: 4,
                  }}
                >
                  Note: {sale.courier_notes}
                </div>
              )}
            </div>

            <div>
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  color: '#9CA3AF',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  marginBottom: 8,
                }}
              >
                Payment Info
              </div>
              <div
                style={{
                  fontSize: 13,
                  color: '#374151',
                  lineHeight: 2,
                }}
              >
                <div>
                  Method:{' '}
                  <strong style={{ textTransform: 'capitalize' }}>
                    {sale.payment_method}
                  </strong>
                </div>
                <div>
                  Status:{' '}
                  <strong
                    style={{
                      color:
                        sale.payment_received >= net ? '#10B981' : '#F59E0B',
                    }}
                  >
                    {sale.payment_received >= net ? 'Paid' : 'Partial'}
                  </strong>
                </div>
                <div>
                  Type:{' '}
                  <strong style={{ textTransform: 'capitalize' }}>
                    {sale.customer_type}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              marginBottom: 20,
            }}
          >
            <thead>
              <tr style={{ background: '#F8FAFC' }}>
                {['#', 'Device', 'IMEI', 'Price', 'Discount', 'Net'].map(
                  (h) => (
                    <th
                      key={h}
                      style={{
                        padding: '10px 12px',
                        textAlign: h === '#' ? 'center' : 'left',
                        fontSize: 11,
                        fontWeight: 700,
                        color: '#6B7280',
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                        borderBottom: '2px solid #E5E7EB',
                      }}
                    >
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {(sale.items || []).map((item, i) => (
                <tr
                  key={i}
                  style={{ borderBottom: '1px solid #F3F4F6' }}
                >
                  <td
                    style={{
                      padding: '10px 12px',
                      textAlign: 'center',
                      color: '#9CA3AF',
                      fontSize: 12,
                    }}
                  >
                    {i + 1}
                  </td>
                  <td style={{ padding: '10px 12px' }}>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>
                      {item.brand} {item.model}
                    </div>
                    <div style={{ fontSize: 11, color: '#9CA3AF' }}>
                      {item.variant} {item.color && `· ${item.color}`}
                    </div>
                  </td>
                  <td
                    style={{
                      padding: '10px 12px',
                      fontFamily: 'JetBrains Mono, monospace',
                      fontSize: 11,
                      color: '#374151',
                    }}
                  >
                    {item.imei}
                  </td>
                  <td style={{ padding: '10px 12px', fontWeight: 600 }}>
                    {fmt(item.sale_price)}
                  </td>
                  <td style={{ padding: '10px 12px', color: '#EF4444' }}>
                    {item.discount > 0 ? `-${fmt(item.discount)}` : '—'}
                  </td>
                  <td
                    style={{
                      padding: '10px 12px',
                      fontWeight: 700,
                      color: '#111827',
                    }}
                  >
                    {fmt(item.sale_price - (item.discount || 0))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <div style={{ minWidth: 240 }}>
              {[
                { label: 'Subtotal', val: fmt(sale.total_amount) },
                sale.discount > 0 && {
                  label: 'Discount',
                  val: `-${fmt(sale.discount)}`,
                  color: '#EF4444',
                },
                sale.delivery_charges > 0 && {
                  label: 'Delivery',
                  val: fmt(sale.delivery_charges),
                },
              ]
                .filter(Boolean)
                .map((row, i) => (
                  <div
                    key={i}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '5px 0',
                      fontSize: 13,
                    }}
                  >
                    <span style={{ color: '#6B7280' }}>{row.label}</span>
                    <span
                      style={{
                        fontWeight: 600,
                        color: row.color || 'inherit',
                      }}
                    >
                      {row.val}
                    </span>
                  </div>
                ))}

              <div
                style={{
                  height: 1,
                  background: '#E5E7EB',
                  margin: '8px 0',
                }}
              />

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 16,
                  fontWeight: 800,
                  color: '#111827',
                  padding: '4px 0',
                }}
              >
                <span>Total</span>
                <span>{fmt(net)}</span>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 13,
                  padding: '4px 0',
                }}
              >
                <span style={{ color: '#6B7280' }}>Paid</span>
                <span style={{ fontWeight: 600, color: '#10B981' }}>
                  {fmt(sale.payment_received)}
                </span>
              </div>

              {net - sale.payment_received > 0 && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 13,
                    padding: '4px 0',
                  }}
                >
                  <span style={{ color: '#6B7280' }}>Balance Due</span>
                  <span style={{ fontWeight: 700, color: '#EF4444' }}>
                    {fmt(net - sale.payment_received)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {settings.invoice_footer && (
            <div
              style={{
                marginTop: 32,
                padding: '14px 20px',
                background: '#F8FAFC',
                borderRadius: 10,
                textAlign: 'center',
                fontSize: 12,
                color: '#9CA3AF',
                borderTop: '2px solid #E5E7EB',
              }}
            >
              {settings.invoice_footer}
            </div>
          )}
        </div>
      </div>

      <style>{`
        @media print {
          @page {
            size: auto;
            margin: 12mm;
          }

          html, body {
            background: #ffffff !important;
            margin: 0 !important;
            padding: 0 !important;
          }

          body * {
            visibility: hidden !important;
          }

          #invoice-content,
          #invoice-content * {
            visibility: visible !important;
          }

          #invoice-content {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
            background: #ffffff !important;
            color: #111827 !important;
            box-shadow: none !important;
          }

          .no-print {
            display: none !important;
          }

          .modal,
          .modal-overlay {
            background: transparent !important;
            box-shadow: none !important;
            overflow: visible !important;
          }
        }
      `}</style>
    </div>
  );
}