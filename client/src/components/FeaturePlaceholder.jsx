export default function FeaturePlaceholder({ title, owner, description }) {
  return (
    <section className="card">
      <span className="badge badge-forest">{owner}</span>
      <h1 style={{ marginTop: '0.75rem', fontSize: '1.75rem' }}>{title}</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: 0 }}>{description}</p>
    </section>
  );
}
