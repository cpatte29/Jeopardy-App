import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../../utils/api';
import MediaUpload from '../media/MediaUpload';

interface ClueForm {
  question: string;
  answer: string;
  value: number;
  isDailyDouble: boolean;
  mediaType?: string | null;
  mediaUrl?: string | null;
}

interface CategoryForm {
  name: string;
  clues: ClueForm[];
}

interface FinalJeopardyForm {
  category: string;
  question: string;
  answer: string;
  mediaType?: string | null;
  mediaUrl?: string | null;
}

const defaultValues = [200, 400, 600, 800, 1000];

function createEmptyCategory(numClues: number = 5): CategoryForm {
  return {
    name: '',
    clues: defaultValues.slice(0, numClues).map(v => ({
      question: '',
      answer: '',
      value: v,
      isDailyDouble: false,
    })),
  };
}

export default function GameEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categories, setCategories] = useState<CategoryForm[]>(
    Array.from({ length: 6 }, () => createEmptyCategory())
  );
  const [hasFinal, setHasFinal] = useState(false);
  const [finalJeopardy, setFinalJeopardy] = useState<FinalJeopardyForm>({
    category: '', question: '', answer: '',
  });
  const [activeClue, setActiveClue] = useState<{ catIdx: number; clueIdx: number } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (id) {
      api.games.get(id).then(game => {
        setTitle(game.title);
        setDescription(game.description || '');
        setCategories(game.categories.map((c: any) => ({
          name: c.name,
          clues: c.clues.map((q: any) => ({
            question: q.question,
            answer: q.answer,
            value: q.value,
            isDailyDouble: q.isDailyDouble,
            mediaType: q.mediaType,
            mediaUrl: q.mediaUrl,
          })),
        })));
        if (game.finalJeopardy) {
          setHasFinal(true);
          setFinalJeopardy(game.finalJeopardy);
        }
      });
    }
  }, [id]);

  const updateCategory = (idx: number, field: string, value: any) => {
    setCategories(prev => prev.map((c, i) => i === idx ? { ...c, [field]: value } : c));
  };

  const updateClue = (catIdx: number, clueIdx: number, field: string, value: any) => {
    setCategories(prev => prev.map((c, ci) =>
      ci === catIdx ? {
        ...c,
        clues: c.clues.map((q, qi) => qi === clueIdx ? { ...q, [field]: value } : q),
      } : c
    ));
  };

  const addCategory = () => {
    const numClues = categories[0]?.clues.length || 5;
    setCategories(prev => [...prev, createEmptyCategory(numClues)]);
  };

  const removeCategory = (idx: number) => {
    if (categories.length <= 1) return;
    setCategories(prev => prev.filter((_, i) => i !== idx));
  };

  const addClueToAll = () => {
    setCategories(prev => prev.map(c => ({
      ...c,
      clues: [...c.clues, {
        question: '', answer: '',
        value: (c.clues[c.clues.length - 1]?.value || 0) + 200,
        isDailyDouble: false,
      }],
    })));
  };

  const handleSave = async () => {
    if (!title.trim()) return alert('Title is required');
    const hasEmpty = categories.some(c => !c.name.trim() || c.clues.some(q => !q.question.trim() || !q.answer.trim()));
    if (hasEmpty) return alert('Fill in all category names, questions, and answers');

    setSaving(true);
    const data = {
      title,
      description,
      categories,
      finalJeopardy: hasFinal ? finalJeopardy : undefined,
    };

    if (id) {
      await api.games.update(id, data);
    } else {
      await api.games.create(data);
    }
    setSaving(false);
    navigate('/');
  };

  const handleMediaUpload = (catIdx: number, clueIdx: number, result: { mediaType: string; mediaUrl: string }) => {
    updateClue(catIdx, clueIdx, 'mediaType', result.mediaType);
    updateClue(catIdx, clueIdx, 'mediaUrl', result.mediaUrl);
    setActiveClue(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-jeopardy-purple to-jeopardy-darkBlue p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-jeopardy-gold">
            {id ? 'Edit Game' : 'Create New Game'}
          </h1>
          <div className="flex gap-3">
            <button onClick={() => navigate('/')} className="btn-secondary">Cancel</button>
            <button onClick={handleSave} disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save Game'}
            </button>
          </div>
        </div>

        <div className="card mb-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Game Title</label>
              <input
                className="input-field"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g. Friday Trivia Night"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Description (optional)</label>
              <input
                className="input-field"
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="e.g. General knowledge trivia"
              />
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {categories.map((cat, catIdx) => (
            <div key={catIdx} className="card">
              <div className="flex items-center gap-4 mb-4">
                <input
                  className="input-field flex-1 text-lg font-bold"
                  value={cat.name}
                  onChange={e => updateCategory(catIdx, 'name', e.target.value)}
                  placeholder={`Category ${catIdx + 1}`}
                />
                <button
                  onClick={() => removeCategory(catIdx)}
                  className="text-red-400 hover:text-red-300 text-sm"
                >
                  Remove
                </button>
              </div>
              <div className="space-y-3">
                {cat.clues.map((clue, clueIdx) => (
                  <div key={clueIdx} className="bg-jeopardy-darkBlue/30 rounded-lg p-4">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-jeopardy-gold font-bold min-w-[60px]">
                        ${clue.value}
                      </span>
                      <input
                        type="number"
                        className="input-field w-24 text-sm"
                        value={clue.value}
                        onChange={e => updateClue(catIdx, clueIdx, 'value', parseInt(e.target.value) || 0)}
                      />
                      <label className="flex items-center gap-2 text-sm text-yellow-400">
                        <input
                          type="checkbox"
                          checked={clue.isDailyDouble}
                          onChange={e => updateClue(catIdx, clueIdx, 'isDailyDouble', e.target.checked)}
                          className="rounded"
                        />
                        Daily Double
                      </label>
                      <button
                        onClick={() => setActiveClue({ catIdx, clueIdx })}
                        className="text-sm text-blue-400 hover:text-blue-300 ml-auto"
                      >
                        {clue.mediaUrl ? '📎 Change Media' : '+ Add Media'}
                      </button>
                      {clue.mediaUrl && (
                        <button
                          onClick={() => { updateClue(catIdx, clueIdx, 'mediaType', null); updateClue(catIdx, clueIdx, 'mediaUrl', null); }}
                          className="text-sm text-red-400 hover:text-red-300"
                        >
                          Remove Media
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">Clue (shown to players)</label>
                        <textarea
                          className="input-field text-sm"
                          rows={2}
                          value={clue.question}
                          onChange={e => updateClue(catIdx, clueIdx, 'question', e.target.value)}
                          placeholder="Enter the clue..."
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">Answer</label>
                        <textarea
                          className="input-field text-sm"
                          rows={2}
                          value={clue.answer}
                          onChange={e => updateClue(catIdx, clueIdx, 'answer', e.target.value)}
                          placeholder="Enter the answer..."
                        />
                      </div>
                    </div>
                    {clue.mediaUrl && (
                      <div className="mt-2 text-sm text-gray-400">
                        📎 {clue.mediaType}: {clue.mediaUrl}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex gap-3 mt-6">
          <button onClick={addCategory} className="btn-secondary">+ Add Category</button>
          <button onClick={addClueToAll} className="btn-secondary">+ Add Row to All</button>
        </div>

        <div className="card mt-6">
          <label className="flex items-center gap-3 mb-4">
            <input
              type="checkbox"
              checked={hasFinal}
              onChange={e => setHasFinal(e.target.checked)}
              className="rounded"
            />
            <span className="text-lg font-bold text-jeopardy-gold">Include Final Jeopardy</span>
          </label>
          {hasFinal && (
            <div className="space-y-3">
              <input
                className="input-field"
                value={finalJeopardy.category}
                onChange={e => setFinalJeopardy(prev => ({ ...prev, category: e.target.value }))}
                placeholder="Final Jeopardy Category"
              />
              <textarea
                className="input-field"
                rows={3}
                value={finalJeopardy.question}
                onChange={e => setFinalJeopardy(prev => ({ ...prev, question: e.target.value }))}
                placeholder="Final Jeopardy Clue"
              />
              <textarea
                className="input-field"
                rows={2}
                value={finalJeopardy.answer}
                onChange={e => setFinalJeopardy(prev => ({ ...prev, answer: e.target.value }))}
                placeholder="Final Jeopardy Answer"
              />
            </div>
          )}
        </div>

        {activeClue && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
            <div className="card max-w-lg w-full">
              <h3 className="text-xl font-bold text-jeopardy-gold mb-4">Upload Media</h3>
              <MediaUpload onUpload={(result) => handleMediaUpload(activeClue.catIdx, activeClue.clueIdx, result)} />
              <div className="mt-4">
                <label className="block text-sm text-gray-400 mb-1">Or paste a YouTube URL</label>
                <input
                  className="input-field"
                  placeholder="https://youtube.com/watch?v=..."
                  onBlur={e => {
                    const url = e.target.value.trim();
                    if (url) {
                      updateClue(activeClue.catIdx, activeClue.clueIdx, 'mediaType', 'youtube');
                      updateClue(activeClue.catIdx, activeClue.clueIdx, 'mediaUrl', url);
                      setActiveClue(null);
                    }
                  }}
                />
              </div>
              <button onClick={() => setActiveClue(null)} className="btn-secondary mt-4 w-full">Close</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
