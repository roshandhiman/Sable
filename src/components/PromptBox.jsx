import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom';
import './PromptBox.css';
const FALLBACK_MODELS = [{ id: 'auto-free', label: 'Auto (Free)' }];

export default function PromptBox({ isDarkMode = true }) {
  const [prompt,setPrompt] = useState('');
  const [models, setModels]=useState(FALLBACK_MODELS)
  const [selectedModel,setSelectedModel] = useState(FALLBACK_MODELS[0].id)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const navigate = useNavigate();
  useEffect(() => {
    fetch('/api/models')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data) && data.length) {
          setModels(data);
          setSelectedModel((current) => data.some((model) => model.id === current) ? current : data[0].id);
        }
      })
      .catch(()=>{});
  }, [])
  const selected = models.find((model)=>model.id===selectedModel)
  function selectModel(id){
    setSelectedModel(id)
    setIsMenuOpen(false)
  }
  function sendPrompt(){
    if(!prompt.trim()) return;
    navigate('/workspace', { state: { prompt, model: selectedModel } });
  }
  return (
    <section className={`prompt-box ${isDarkMode ? 'dark' : 'light'}`}>
      <textarea
        className="prompt-input"
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="What website shall we build?"
        rows={4}
      />

      <div className="prompt-actions">
        <div className="model-picker">
          <button
            className="model-trigger"
            type="button"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-expanded={isMenuOpen}
          >
            <span className="model-status" />
            <span>{selected?.label || 'Select model'}</span>
            <span className="model-chevron">{isMenuOpen ? '⌃' : '⌄'}</span>
          </button>

          {isMenuOpen && (
            <div className="model-menu">
              <span className="model-menu-label">Choose a model</span>
              {models.map((model) => (
                <button
                  className={`model-option ${model.id === selectedModel ? 'is-selected' : ''}`}
                  key={model.id}
                  type="button"
                  onClick={() => selectModel(model.id)}
                >
                  <span>{model.label}</span>
                  {model.id === selectedModel && <span className="model-check">✓</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          className="send-button"
          type="button"
          onClick={sendPrompt}
        >
          Send <span>↑</span>
        </button>
      </div>
    </section>
  )
}
