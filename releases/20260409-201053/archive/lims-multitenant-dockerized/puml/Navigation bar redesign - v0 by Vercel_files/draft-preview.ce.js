/**
 * Draft Preview Custom Element
 *
 * A lightweight custom element that displays saved TipTap drafts from localStorage
 * before React hydration. Once the actual TipTap editor mounts, this element is cleared
 * and hidden to hand off to the real editor.
 *
 * Usage:
 * <draft-preview storage-key="draft:chat-id-123"></draft-preview>
 */

class DraftPreview extends HTMLElement {
  constructor() {
    super()
    this.attachShadow({ mode: 'open' })
  }

  connectedCallback() {
    // Check if we have a placeholder injected by the inline script
    const placeholder = this.querySelector('._draft-placeholder')

    if (placeholder && placeholder.innerHTML) {
      // Use the pre-injected content for instant display
      this.renderContent(placeholder.innerHTML)
      placeholder.remove()
    } else {
      // Fallback: load from localStorage
      const storageKey = this.getAttribute('storage-key')
      if (storageKey) {
        this.loadDraft(storageKey)
      }
    }
  }

  loadDraft(storageKey) {
    try {
      const draftsJson = localStorage.getItem('v0-local-drafts')
      if (!draftsJson) return

      const drafts = JSON.parse(draftsJson)
      const draft = drafts[storageKey]

      if (!draft || !draft.html) return

      // Sanitize and render the HTML
      const sanitizedHTML = this.sanitizeHTML(draft.html)
      this.renderContent(sanitizedHTML)
    } catch (error) {
      console.debug('draft-preview: error loading draft', error)
    }
  }

  sanitizeHTML(html) {
    // Create a temporary div to parse HTML
    const temp = document.createElement('div')
    temp.innerHTML = html

    // Remove dangerous elements
    const dangerousElements = temp.querySelectorAll(
      'script, style, iframe, object, embed',
    )
    dangerousElements.forEach((el) => el.remove())

    // Remove event handler attributes (onclick, onerror, etc.)
    const allElements = temp.querySelectorAll('*')
    allElements.forEach((el) => {
      // Remove all attributes starting with 'on'
      Array.from(el.attributes).forEach((attr) => {
        if (attr.name.toLowerCase().startsWith('on')) {
          el.removeAttribute(attr.name)
        }
      })
    })

    return temp.innerHTML
  }

  renderContent(html) {
    if (!this.shadowRoot) return

    // Create minimal TipTap-compatible styling
    const style = document.createElement('style')
    style.textContent = `
      :host {
        display: block;
        font-family: inherit;
        color: inherit;
        font-size: inherit;
        line-height: inherit;
      }

      .draft-preview-content {
        outline: none;
        white-space: pre-wrap;
        word-wrap: break-word;
      }

      /* Basic TipTap paragraph styling */
      .draft-preview-content p {
        margin: 0;
        padding: 0;
      }

      .draft-preview-content p:not(:last-child) {
        margin-bottom: 0.5em;
      }

      /* Preserve other common TipTap elements */
      .draft-preview-content strong {
        font-weight: 600;
      }

      .draft-preview-content em {
        font-style: italic;
      }

      .draft-preview-content code {
        font-family: monospace;
        background-color: rgba(0, 0, 0, 0.05);
        padding: 0.2em 0.4em;
        border-radius: 3px;
      }
    `

    const content = document.createElement('div')
    content.className = 'draft-preview-content'
    content.innerHTML = html

    this.shadowRoot.innerHTML = ''
    this.shadowRoot.appendChild(style)
    this.shadowRoot.appendChild(content)

    // Make the element visible
    this.style.display = 'block'
  }

  /**
   * Public method to clear the preview and hide the element
   * Called when the real TipTap editor is ready to take over
   */
  clear() {
    if (this.shadowRoot) {
      this.shadowRoot.innerHTML = ''
    }
    this.style.display = 'none'
  }
}

// Define the custom element
if (!customElements.get('draft-preview')) {
  customElements.define('draft-preview', DraftPreview)
}
