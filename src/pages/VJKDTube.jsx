import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth';
import { deleteLibraryContent, listLibraryContent, saveLibraryContent } from '../mediaLibrary';
import { uid } from '../store';

const TABS = [
  { id: 'documents', label: 'Documents', accept: '.pdf,.doc,.docx,.txt,.rtf,.ppt,.pptx,.xls,.xlsx' },
  { id: 'audio', label: 'Audio', accept: 'audio/*' },
  { id: 'video', label: 'Video', accept: 'video/*' },
  { id: 'notes', label: 'Notes' },
];

const emptyDraft = () => ({ title: '', details: '', source: 'file', url: '', file: null, body: '' });

function youtubeEmbedUrl(value) {
  try {
    const url = new URL(value);
    let videoId = '';
    if (url.hostname === 'youtu.be') videoId = url.pathname.slice(1);
    if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname)) {
      videoId = url.searchParams.get('v') || url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1] || '';
    }
    return /^[\w-]{11}$/.test(videoId) ? `https://www.youtube.com/embed/${videoId}` : '';
  } catch {
    return '';
  }
}

function LibraryCard({ item, onDelete, onEdit }) {
  const [fileUrl, setFileUrl] = useState('');
  useEffect(() => {
    if (!item.file) {
      setFileUrl('');
      return undefined;
    }
    const url = URL.createObjectURL(item.file);
    setFileUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [item.file]);

  return (
    <article className="tube-card">
      <div className="tube-card-heading">
        <div>
          <h3>{item.title}</h3>
          <small>{new Date(item.createdAt).toLocaleDateString()}</small>
        </div>
        <div className="tube-card-actions">
          {item.kind === 'notes' && <button type="button" onClick={() => onEdit(item)}>Edit</button>}
          <button type="button" className="tube-delete" onClick={() => onDelete(item)}>Delete</button>
        </div>
      </div>
      {item.details && <p className="tube-details">{item.details}</p>}
      {item.kind === 'notes' && <p className="tube-note-body">{item.body}</p>}
      {item.kind === 'audio' && item.file && fileUrl && <audio className="tube-player" controls src={fileUrl} />}
      {item.kind === 'video' && item.file && fileUrl && <video className="tube-player" controls src={fileUrl} />}
      {item.kind === 'documents' && item.file && fileUrl && (
        <a className="tube-content-link" href={fileUrl} download={item.fileName}>Download {item.fileName}</a>
      )}
      {!item.file && item.url && item.kind === 'audio' && <audio className="tube-player" controls src={item.url} />}
      {!item.file && item.url && item.kind === 'video' && (
        youtubeEmbedUrl(item.url)
          ? <iframe className="tube-youtube" src={youtubeEmbedUrl(item.url)} title={item.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
          : <video className="tube-player" controls src={item.url} />
      )}
      {!item.file && item.url && item.kind === 'documents' && (
        <a className="tube-content-link" href={item.url} target="_blank" rel="noreferrer">Open link</a>
      )}
    </article>
  );
}

export default function VJKDTube() {
  const { userId } = useAuth();
  const [activeTab, setActiveTab] = useState('documents');
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState(emptyDraft);
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadContent = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await listLibraryContent(userId));
      setError('');
    } catch (err) {
      setError(err.message || 'Unable to load VJKDTube content.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => { loadContent(); }, [loadContent]);

  const selectedItems = items
    .filter((item) => item.kind === activeTab)
    .filter((item) => `${item.title} ${item.details || ''} ${item.body || ''}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  function startCreate() {
    setEditing(null);
    setDraft(emptyDraft());
    setError('');
    setFormOpen(true);
  }

  function startEdit(item) {
    setEditing(item);
    setDraft({ title: item.title, details: item.details || '', body: item.body || '', source: 'file', url: '', file: null });
    setError('');
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditing(null);
    setDraft(emptyDraft());
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const title = draft.title.trim();
    if (!title) {
      setError('Enter a title.');
      return;
    }

    const content = {
      id: editing?.id || uid(),
      ownerId: userId,
      kind: activeTab,
      title,
      details: draft.details.trim(),
      createdAt: editing?.createdAt || new Date().toISOString(),
    };

    if (activeTab === 'notes') {
      if (!draft.body.trim()) {
        setError('Enter note text.');
        return;
      }
      content.body = draft.body.trim();
    } else if (draft.source === 'file') {
      if (!draft.file && !editing) {
        setError('Choose a file to upload.');
        return;
      }
      if (draft.file) {
        content.file = draft.file;
        content.fileName = draft.file.name;
      } else {
        content.file = editing.file;
        content.fileName = editing.fileName;
      }
    } else {
      try {
        const url = new URL(draft.url.trim());
        if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
        content.url = url.href;
      } catch {
        setError('Enter a valid http or https URL.');
        return;
      }
    }

    try {
      await saveLibraryContent(content);
      closeForm();
      await loadContent();
    } catch (err) {
      setError(err.message || 'Unable to save VJKDTube content.');
    }
  }

  async function handleDelete(item) {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    try {
      await deleteLibraryContent(item.id);
      await loadContent();
    } catch (err) {
      setError(err.message || 'Unable to delete VJKDTube content.');
    }
  }

  return (
    <>
      <h1>VJKDTube</h1>
      <section className="card tube-library">
        <div className="tube-intro">
          <div>
            <h2>Your library</h2>
            <p>Keep documents, audio, video, and notes together in your browser.</p>
          </div>
          <button className="primary" type="button" onClick={startCreate}>Add to library</button>
        </div>
        <div className="tube-tabs" role="tablist" aria-label="Library content type">
          {TABS.map((tab) => (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={activeTab === tab.id ? 'active' : ''}
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); setFormOpen(false); setQuery(''); }}
            >{tab.label}<span>{items.filter((item) => item.kind === tab.id).length}</span></button>
          ))}
        </div>
        <label className="tube-search">
          <span>Search {TABS.find((tab) => tab.id === activeTab).label.toLowerCase()}</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your library" />
        </label>

        {error && <p className="tube-error" role="alert">{error}</p>}
        {formOpen && (
          <form className="tube-form" onSubmit={handleSubmit}>
            <div className="tube-form-heading">
              <h3>{editing ? 'Edit note' : `Add ${activeTab === 'notes' ? 'note' : TABS.find((tab) => tab.id === activeTab).label.toLowerCase()}`}</h3>
              <button type="button" onClick={closeForm}>Cancel</button>
            </div>
            <label>Title<input required value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></label>
            {activeTab === 'notes' ? (
              <label>Note<textarea required rows="5" value={draft.body} onChange={(event) => setDraft({ ...draft, body: event.target.value })} /></label>
            ) : (
              <>
                <label>Description (optional)<input value={draft.details} onChange={(event) => setDraft({ ...draft, details: event.target.value })} /></label>
                {!editing && <div className="tube-source">
                  <label><input type="radio" name="tube-source" checked={draft.source === 'file'} onChange={() => setDraft({ ...draft, source: 'file' })} /> Upload file</label>
                  <label><input type="radio" name="tube-source" checked={draft.source === 'url'} onChange={() => setDraft({ ...draft, source: 'url' })} /> Add URL</label>
                </div>}
                {draft.source === 'file' && !editing
                  ? <label>File<input type="file" accept={TABS.find((tab) => tab.id === activeTab).accept} onChange={(event) => setDraft({ ...draft, file: event.target.files?.[0] || null })} /></label>
                  : draft.source === 'url' && <label>URL<input type="url" required value={draft.url} onChange={(event) => setDraft({ ...draft, url: event.target.value })} placeholder="https://" /></label>}
              </>
            )}
            <button className="primary" type="submit">{editing ? 'Save changes' : 'Add to library'}</button>
          </form>
        )}

        {loading ? <p className="tube-empty">Loading your library...</p>
          : selectedItems.length ? <div className="tube-grid">
            {selectedItems.map((item) => <LibraryCard key={item.id} item={item} onDelete={handleDelete} onEdit={startEdit} />)}
          </div>
            : <p className="tube-empty">{query ? 'No matching content.' : `No ${activeTab} yet. Add something to your library to get started.`}</p>}
      </section>
    </>
  );
}
