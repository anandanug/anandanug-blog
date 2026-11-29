import { visit } from 'unist-util-visit'

/**
 * Margin note: a bracket beside a block of text with a short handwritten label in the margin.
 *
 * Usage in Markdown:
 *
 *   :::note[fair warning]
 *   The paragraph(s) the note points at.
 *   :::
 *
 * `:::note{label="fair warning"}` works too.
 * Renders:
 *   <div class="margin-note">
 *     <div class="margin-note-body">…</div>
 *     <span class="margin-note-label">fair warning</span>
 *   </div>
 */
export default function remarkMarginNote() {
  return (tree) => {
    visit(tree, 'containerDirective', (node) => {
      if (node.name !== 'note') return

      // `[label]` arrives as a first paragraph flagged with data.directiveLabel
      const first = node.children[0]
      const hasBracketLabel = first?.type === 'paragraph' && first.data?.directiveLabel
      const labelChildren = hasBracketLabel
        ? first.children
        : node.attributes?.label
          ? [{ type: 'text', value: node.attributes.label }]
          : []
      const bodyChildren = hasBracketLabel ? node.children.slice(1) : node.children

      node.data = {
        hName: 'div',
        hProperties: { className: ['margin-note'] }
      }
      node.children = [
        {
          type: 'marginNoteBody',
          data: { hName: 'div', hProperties: { className: ['margin-note-body'] } },
          children: bodyChildren
        },
        ...(labelChildren.length
          ? [
              {
                type: 'marginNoteLabel',
                data: { hName: 'span', hProperties: { className: ['margin-note-label'] } },
                children: labelChildren
              }
            ]
          : [])
      ]
    })
  }
}
