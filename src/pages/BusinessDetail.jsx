import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { fetchBusinessBySlug } from '../services/gcrApi'
import './BusinessDetail.css'

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function fmt12(t) {
  if (!t) return ''
  const [h, m] = t.split(':')
  const hr = parseInt(h, 10)
  const ampm = hr >= 12 ? 'PM' : 'AM'
  const h12 = hr === 0 ? 12 : hr > 12 ? hr - 12 : hr
  return `${h12}:${m} ${ampm}`
}

function HoursSection({ hours }) {
  const today = new Date().getDay()
  return (
    <div className="detail-section">
      <h3>Hours</h3>
      <div className="hours-list">
        {hours.map(row => {
          const isToday = row.day_of_week === today
          return (
            <div key={row.day_of_week} className={`hours-row ${isToday ? 'hours-today' : ''}`}>
              <span className="hours-day">{DAYS[row.day_of_week]}</span>
              <span className="hours-time">
                {row.is_closed ? 'Closed' : `${fmt12(row.open_time)} – ${fmt12(row.close_time)}`}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function ListSection({ title, icon, items, getLabel }) {
  if (!items || items.length === 0) return null
  return (
    <div className="detail-section">
      <h3>{title}</h3>
      <div className="detail-list">
        {items.map((item, i) => (
          <div key={item.id || i} className="detail-list-item">
            <span>{icon}</span>
            <span>{getLabel(item)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function PricingSection({ pricing }) {
  if (!pricing || pricing.length === 0) return null
  return (
    <div className="detail-section">
      <h3>Pricing</h3>
      <div className="pricing-list">
        {pricing.map((p, i) => (
          <div key={p.id || i} className="pricing-row">
            <span className="pricing-label">{p.label || p.title || p.item_name}</span>
            <span className="pricing-price">
              {p.price != null ? `$${p.price}` : p.price_text || ''}
              {p.unit ? ` / ${p.unit}` : ''}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function QnaSection({ qna }) {
  if (!qna || qna.length === 0) return null
  return (
    <div className="detail-section">
      <h3>FAQ</h3>
      <div className="qna-list">
        {qna.map((q, i) => (
          <div key={q.id || i} className="qna-item">
            <div className="qna-q">{q.question}</div>
            {q.answer && <div className="qna-a">{q.answer}</div>}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function BusinessDetail() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { addSavedPlace, removeSavedPlace, savedPlaces } = useApp()

  const [b, setB] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [communityPhotos, setCommunityPhotos] = useState([])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetchBusinessBySlug(slug)
      .then(data => { if (!cancelled) { setB(data); setLoading(false) } })
      .catch(e => { if (!cancelled) { setError(e.message); setLoading(false) } })
    // Fetch approved community photos in parallel
    const API = import.meta.env.VITE_API_BASE || 'https://cybercheck-api-database.vercel.app'
    fetch(`${API}/api/gcr/community-photos/${encodeURIComponent(slug)}`)
      .then(r => r.ok ? r.json() : { photos: [] })
      .then(d => { if (!cancelled) setCommunityPhotos(d.photos || []) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [slug])

  if (loading) return <div className="page safe-top" style={{padding:'20px',color:'white'}}>Loading…</div>
  if (error)   return <div className="page safe-top" style={{padding:'20px',color:'white'}}>Error: {error}</div>
  if (!b)      return <div className="page safe-top" style={{padding:'20px',color:'white'}}>Not found</div>

  const isSaved = savedPlaces.some(p => p.id === b.id)
  const isActivity = b.category === 'activities'
  const isFood = b.category === 'food'
  const isNightlife = b.category === 'nightlife'

  function share() {
    const url = window.location.href
    if (navigator.share) navigator.share({ title: b.name, url }).catch(() => {})
    else { navigator.clipboard?.writeText(url); alert('Link copied') }
  }

  function getDirections() {
    if (b.directions_url) return window.open(b.directions_url, '_blank')
    if (b.latitude && b.longitude) return window.open(`https://maps.google.com/?q=${b.latitude},${b.longitude}`, '_blank')
    if (b.address) return window.open(`https://maps.google.com/?q=${encodeURIComponent(b.address)}`, '_blank')
  }

  function call() {
    if (b.phone) window.location.href = `tel:${b.phone}`
  }

  return (
    <div className="detail-page">
      <div className="detail-hero">
        {b.hero_image_url && <img src={b.hero_image_url} alt={b.name} />}
        <div className="detail-hero-overlay" />
        <button className="back-btn-sm detail-back" onClick={() => navigate(-1)}>
          <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} width={20} height={20}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        {b.verified && <div className="detail-verified">✓ Verified</div>}
      </div>

      <div className="detail-content">
        {/* Name + rating */}
        <div className="detail-top">
          <div>
            <h1 className="detail-name">{b.name}</h1>
            {b.subtitle && <div className="detail-sub">{b.subtitle}</div>}
          </div>
          {b.rating ? (
            <div className="detail-rating">
              <div>⭐ {b.rating}</div>
              {b.review_count > 0 && <div className="detail-reviews">{b.review_count} reviews</div>}
            </div>
          ) : null}
        </div>

        {/* Badges */}
        {(b.live_music || b.happy_hour || (b.tags && b.tags.length > 0)) && (
          <div className="detail-badges">
            {b.live_music && <span className="badge badge-live">🎵 Live Music</span>}
            {b.happy_hour && <span className="badge badge-happy">🍹 Happy Hour {b.happy_hour}</span>}
            {(b.tags || []).slice(0, 6).map(t => <span key={t} className="badge badge-waterfront">{t}</span>)}
          </div>
        )}

        {/* CTAs */}
        <div className="detail-ctas">
          <button
            className={isSaved ? 'cta-saved' : 'cta-add'}
            onClick={() => isSaved ? removeSavedPlace(b.id) : addSavedPlace(b)}
          >
            {isSaved ? '✓ Added to Trip' : '+ Add to Trip'}
          </button>
          {b.booking_url && (
            <a className="cta-book-detail" href={b.booking_url} target="_blank" rel="noopener noreferrer">
              📅 Book Now
            </a>
          )}
        </div>

        {/* Action buttons */}
        <div className="detail-row">
          {(b.directions_url || b.latitude || b.address) && (
            <button className="detail-action-btn" onClick={getDirections}>
              <span>🗺️</span>
              <span>Directions</span>
            </button>
          )}
          {b.phone && (
            <button className="detail-action-btn" onClick={call}>
              <span>📞</span>
              <span>Call</span>
            </button>
          )}
          <button className="detail-action-btn" onClick={share}>
            <span>↗️</span>
            <span>Share</span>
          </button>
        </div>

        {/* About */}
        {b.description && (
          <div className="detail-section">
            <h3>About</h3>
            <p>{b.description}</p>
          </div>
        )}

        {/* About bullets */}
        {b.about_bullets && b.about_bullets.length > 0 && (
          <div className="detail-list">
            {b.about_bullets.map((bullet, i) => (
              <div key={bullet.id || i} className="detail-list-item">
                <span>•</span>
                <span>{bullet.text || bullet.body_text || bullet.label}</span>
              </div>
            ))}
          </div>
        )}

        {/* Key info grid */}
        <div className="detail-info-grid">
          {b.address && (
            <div className="info-item">
              <span className="info-icon">📍</span>
              <span>{b.address}</span>
            </div>
          )}
          {b.price_per_person && (
            <div className="info-item">
              <span className="info-icon">💰</span>
              <span>{b.price_per_person}</span>
            </div>
          )}
          {b.duration && (
            <div className="info-item">
              <span className="info-icon">⏱</span>
              <span>{b.duration}</span>
            </div>
          )}
          {b.happy_hour && (
            <div className="info-item">
              <span className="info-icon">🍹</span>
              <span>Happy Hour: {b.happy_hour}{b.hh_description ? ` · ${b.hh_description}` : ''}</span>
            </div>
          )}
        </div>

        {/* Perfect For */}
        {b.perfect_for && b.perfect_for.length > 0 && (
          <div className="detail-section">
            <h3>Perfect For</h3>
            <div className="detail-pills">
              {b.perfect_for.map((p, i) => (
                <span key={p.id || i} className="detail-pill">{p.label}</span>
              ))}
            </div>
          </div>
        )}

        {/* Features */}
        {b.features && b.features.length > 0 && (
          <div className="detail-section">
            <h3>Features</h3>
            <div className="detail-pills">
              {b.features.map((f, i) => (
                <span key={f.id || i} className="detail-pill">✓ {f.label}</span>
              ))}
            </div>
          </div>
        )}

        {/* Hours */}
        {b.hours && b.hours.length > 0 && <HoursSection hours={b.hours} />}

        {/* Photos */}
        {b.photos && b.photos.length > 1 && (
          <div className="detail-section">
            <h3>Photos</h3>
            <div className="photos-scroll">
              {b.photos.map((url, i) => (
                <img key={i} src={url} alt="" className="photo-thumb"
                  onError={e => { e.target.style.display = 'none' }} />
              ))}
            </div>
          </div>
        )}

        {/* ── ACTIVITY-SPECIFIC ─────────────────────────── */}
        {isActivity && (
          <>
            <ListSection title="Activities" icon="🏄" items={b.activities}
              getLabel={a => `${a.title || a.name}${a.duration ? ` · ${a.duration}` : ''}`} />

            <PricingSection pricing={b.pricing} />

            <ListSection title="What's Included" icon="✓" items={b.whats_included}
              getLabel={w => w.label || w.title || w.description} />

            <ListSection title="Requirements" icon="ℹ️" items={b.requirements}
              getLabel={r => r.label || r.requirement || r.description} />

            {b.fleet && b.fleet.length > 0 && (
              <div className="detail-section">
                <h3>Our Fleet</h3>
                <div className="fleet-list">
                  {b.fleet.map((f, i) => (
                    <div key={f.id || i} className="fleet-item">
                      <div className="fleet-name">{f.name || f.title}</div>
                      {f.capacity && <div className="fleet-meta">Up to {f.capacity} guests</div>}
                      {f.description && <div className="fleet-desc">{f.description}</div>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <ListSection title="Add-Ons" icon="➕" items={b.addons}
              getLabel={a => `${a.label || a.title}${a.price != null ? ` — $${a.price}` : ''}`} />

            {b.meeting_points && b.meeting_points.length > 0 && (
              <div className="detail-section">
                <h3>Meeting Point</h3>
                <div className="detail-list">
                  {b.meeting_points.map((m, i) => (
                    <div key={m.id || i} className="detail-list-item">
                      <span>📍</span>
                      <div>
                        <div style={{fontWeight:600,color:'#fff'}}>{m.name || m.label}</div>
                        {m.address && <div style={{fontSize:12,color:'rgba(255,255,255,.5)',marginTop:2}}>{m.address}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <ListSection title="Policies" icon="📋" items={b.policies}
              getLabel={p => p.label || p.title || p.description} />
          </>
        )}

        {/* ── FOOD / NIGHTLIFE ──────────────────────────── */}
        {(isFood || isNightlife) && (
          <>
            {b.menu && b.menu.items && b.menu.items.length > 0 && (
              <div className="detail-section">
                <h3>Menu Highlights</h3>
                <div className="detail-list">
                  {b.menu.items.slice(0, 8).map(item => (
                    <div key={item.id || item.item_name} className="detail-list-item">
                      <span>🍽️</span>
                      <span>{item.item_name}{item.price ? ` — $${item.price}` : ''}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {b.drinks && b.drinks.items && b.drinks.items.length > 0 && (
              <div className="detail-section">
                <h3>Drinks</h3>
                <div className="detail-list">
                  {b.drinks.items.slice(0, 8).map(item => (
                    <div key={item.id || item.item_name} className="detail-list-item">
                      <span>🍹</span>
                      <span>{item.item_name}{item.price ? ` — $${item.price}` : ''}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {b.happy_hour_items && b.happy_hour_items.length > 0 && (
              <div className="detail-section">
                <h3>Happy Hour Deals</h3>
                <div className="detail-list">
                  {b.happy_hour_items.map((item, i) => (
                    <div key={item.id || i} className="detail-list-item">
                      <span>🏷️</span>
                      <span>{item.item_name || item.label}{item.price ? ` — $${item.price}` : ''}{item.description ? ` · ${item.description}` : ''}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* ── SHOPPING ──────────────────────────────────── */}
        {b.shopping && b.shopping.items && b.shopping.items.length > 0 && (
          <div className="detail-section">
            <h3>Products</h3>
            <div className="detail-list">
              {b.shopping.items.slice(0, 8).map(item => (
                <div key={item.id || item.item_name} className="detail-list-item">
                  <span>🛍️</span>
                  <span>{item.item_name || item.name}{item.price ? ` — $${item.price}` : ''}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── ALL TYPES ─────────────────────────────────── */}
        {b.specials && b.specials.length > 0 && (
          <div className="detail-section">
            <h3>Specials</h3>
            <div className="detail-list">
              {b.specials.map(s => (
                <div key={s.id} className="detail-list-item">
                  <span>🏷️</span>
                  <span>{s.title || s.special_name || s.description}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {b.events && b.events.length > 0 && (
          <div className="detail-section">
            <h3>Upcoming Events</h3>
            <div className="detail-list">
              {b.events.slice(0, 5).map(e => (
                <div key={e.id} className="detail-list-item">
                  <span>🎉</span>
                  <span>{e.title}{e.event_date ? ` — ${new Date(e.event_date).toLocaleDateString()}` : ''}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <QnaSection qna={b.qna} />

        {communityPhotos.length > 0 && (
          <div className="detail-section">
            <h3>📸 Guest Photos</h3>
            <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:6}}>
              {communityPhotos.map(p => (
                <div key={p.id} style={{aspectRatio:'1',borderRadius:10,overflow:'hidden',background:'rgba(255,255,255,.06)'}}>
                  <img src={p.image_url} alt={p.caption || 'Guest photo'} style={{width:'100%',height:'100%',objectFit:'cover'}}
                    onError={e => { e.target.style.display='none' }} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
