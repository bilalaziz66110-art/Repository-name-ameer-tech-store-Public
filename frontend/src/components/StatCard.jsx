export default function StatCard({ icon: Icon, label, value, sub, color = '#2563EB', bgColor = '#dbeafe' }) {
  return (
    <div className="stat-card">
      <div className="stat-card-icon" style={{ background: bgColor }}>
        <Icon size={20} color={color} strokeWidth={2.2} />
      </div>
      <div className="stat-card-value">{value}</div>
      <div className="stat-card-label">{label}</div>
      {sub && <div className="stat-card-sub">{sub}</div>}
    </div>
  );
}