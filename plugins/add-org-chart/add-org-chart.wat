;; add-org-chart: on a Ping (the app invokes its one command), asks the host
;; through `opmio.request` to add an org-chart starter — a lead over three
;; departments, each with two roles under it, already joined by nine edges —
;; ignores the answer, and answers the call with a Pong.
;;
;; Only the two imports API 2 allows: `opmio.api_version` and `opmio.request`.
;; It never reads a file or the network.
;;
;; The request is a postcard-encoded `Request::ApplyOps`, so the nodes and the
;; edges between them land as one batch, and so as one undoable step:
;;   Request tag 6 (ApplyOps)
;;   ApplyOpsRequest { ops: Vec<Op> } — varint count, then each Op
;;   Op tag 0 (AddNode) followed by a NewNode; tag 1 (AddEdge) followed by a
;;   NewEdge. Every node comes before the edge that names its key.
;;   NewNode { key, text, rect, shape, fill, stroke }
;;   NewEdge { from_key, to_key, label, arrow }
;; A string is a varint byte length then UTF-8 bytes; a float is little-endian
;; f32; an Option is 0 (None) or 1 (Some). A Shape is an option tag, then its
;; variant tag: 1 is RoundedRectangle { radius } and carries an f32, 4 Pill
;; carries nothing. Color is r, g, b, a and Stroke is color, width. An edge's
;; label and arrow are both always None (0): no text on the line, and the host
;; draws its default head.
(module
  (import "opmio" "api_version" (func $api_version (result i32)))
  (import "opmio" "request" (func $request (param i32 i32) (result i64)))

  (memory (export "memory") 2 64)
  (global $heap (mut i32) (i32.const 4096))

  ;; Node keys, one slot each: the lead, three departments, six roles.
  (data (i32.const 64) "lead")
  (data (i32.const 96) "dept-product")
  (data (i32.const 128) "dept-rd")
  (data (i32.const 160) "dept-market")
  (data (i32.const 192) "pm")
  (data (i32.const 224) "designer")
  (data (i32.const 256) "frontend")
  (data (i32.const 288) "backend")
  (data (i32.const 320) "ops")
  (data (i32.const 352) "growth")
  ;; Node texts, one slot each, in the same order.
  (data (i32.const 512) "负责人")
  (data (i32.const 544) "产品部")
  (data (i32.const 576) "研发部")
  (data (i32.const 608) "市场部")
  (data (i32.const 640) "产品经理")
  (data (i32.const 672) "设计师")
  (data (i32.const 704) "前端")
  (data (i32.const 736) "后端")
  (data (i32.const 768) "运营")
  (data (i32.const 800) "推广")

  ;; A bump allocator: the host asks for memory in a plugin it has just loaded,
  ;; so nothing is ever given back.
  (func $alloc (export "alloc") (param $len i32) (result i32)
    (local $ptr i32) (local $need i32) (local $pages i32)
    (local.set $ptr (global.get $heap))
    (local.set $need (i32.and (i32.add (i32.add (local.get $ptr) (local.get $len)) (i32.const 15)) (i32.const -16)))
    (if (i32.gt_u (local.get $need) (i32.shl (memory.size) (i32.const 16)))
      (then
        (local.set $pages (i32.div_u (i32.add (i32.sub (local.get $need) (i32.shl (memory.size) (i32.const 16))) (i32.const 65535)) (i32.const 65536)))
        (drop (memory.grow (local.get $pages)))))
    (global.set $heap (local.get $need))
    (local.get $ptr))

  (func (export "free") (param i32 i32))

  ;; A postcard varint, written at $out; how many bytes it took.
  (func $write (param $out i32) (param $value i64) (result i32)
    (local $at i32) (local $byte i32)
    (local.set $at (local.get $out))
    (loop $more
      (local.set $byte (i32.wrap_i64 (i64.and (local.get $value) (i64.const 127))))
      (local.set $value (i64.shr_u (local.get $value) (i64.const 7)))
      (if (i64.ne (local.get $value) (i64.const 0))
        (then
          (i32.store8 (local.get $at) (i32.or (local.get $byte) (i32.const 128)))
          (local.set $at (i32.add (local.get $at) (i32.const 1)))
          (br $more))
        (else
          (i32.store8 (local.get $at) (local.get $byte))
          (local.set $at (i32.add (local.get $at) (i32.const 1))))))
    (i32.sub (local.get $at) (local.get $out)))

  ;; Writes a String field: varint length, then its UTF-8 bytes.
  (func $string (param $out i32) (param $from i32) (param $len i32) (result i32)
    (local $at i32)
    (local.set $at (i32.add (local.get $out) (call $write (local.get $out) (i64.extend_i32_u (local.get $len)))))
    (memory.copy (local.get $at) (local.get $from) (local.get $len))
    (i32.add (local.get $at) (local.get $len)))

  ;; Writes one little-endian f32 field.
  (func $float (param $out i32) (param $value f32) (result i32)
    (i32.store (local.get $out) (i32.reinterpret_f32 (local.get $value)))
    (i32.add (local.get $out) (i32.const 4)))

  ;; Writes one NewNode { key, text, rect, shape, fill, stroke } and returns
  ;; where the next one goes. Every node here has an opaque fill and a stroke,
  ;; so fill and stroke are both Some. $shape is the Shape variant tag and
  ;; $radius the payload of RoundedRectangle { radius } (tag 1), the only
  ;; variant here that has one; Pill (4) is the tag alone.
  (func $node
    (param $out i32)
    (param $key i32) (param $key_len i32)
    (param $text i32) (param $text_len i32)
    (param $x f32) (param $y f32) (param $w f32) (param $h f32)
    (param $shape i32) (param $radius f32)
    (param $fill_r f32) (param $fill_g f32) (param $fill_b f32)
    (param $stroke_r f32) (param $stroke_g f32) (param $stroke_b f32)
    (param $stroke_w f32)
    (result i32)
    (local $at i32)
    ;; key: String.
    (local.set $at (call $string (local.get $out) (local.get $key) (local.get $key_len)))
    ;; text: String.
    (local.set $at (call $string (local.get $at) (local.get $text) (local.get $text_len)))
    ;; rect: Rect { x, y, w, h }, four f32.
    (local.set $at (call $float (local.get $at) (local.get $x)))
    (local.set $at (call $float (local.get $at) (local.get $y)))
    (local.set $at (call $float (local.get $at) (local.get $w)))
    (local.set $at (call $float (local.get $at) (local.get $h)))
    ;; shape: Some(<variant>) — option tag 1, the Shape variant tag, then the
    ;; radius only when the variant is RoundedRectangle { radius } (tag 1).
    (i32.store8 (local.get $at) (i32.const 1))
    (local.set $at (i32.add (local.get $at) (i32.const 1)))
    (i32.store8 (local.get $at) (local.get $shape))
    (local.set $at (i32.add (local.get $at) (i32.const 1)))
    (if (i32.eq (local.get $shape) (i32.const 1))
      (then
        (local.set $at (call $float (local.get $at) (local.get $radius)))))
    ;; fill: Some(Color { r, g, b, a }) — option tag 1, three channels, alpha 1.
    (i32.store8 (local.get $at) (i32.const 1))
    (local.set $at (i32.add (local.get $at) (i32.const 1)))
    (local.set $at (call $float (local.get $at) (local.get $fill_r)))
    (local.set $at (call $float (local.get $at) (local.get $fill_g)))
    (local.set $at (call $float (local.get $at) (local.get $fill_b)))
    (local.set $at (call $float (local.get $at) (f32.const 1)))
    ;; stroke: Some(Stroke { color, width }) — option tag 1, Color rgba, width.
    (i32.store8 (local.get $at) (i32.const 1))
    (local.set $at (i32.add (local.get $at) (i32.const 1)))
    (local.set $at (call $float (local.get $at) (local.get $stroke_r)))
    (local.set $at (call $float (local.get $at) (local.get $stroke_g)))
    (local.set $at (call $float (local.get $at) (local.get $stroke_b)))
    (local.set $at (call $float (local.get $at) (f32.const 1)))
    (local.set $at (call $float (local.get $at) (local.get $stroke_w)))
    (local.get $at))

  ;; Writes one NewEdge { from_key, to_key, label, arrow } and returns where
  ;; the next one goes. from_key and to_key name nodes added earlier in the
  ;; same batch. $labelled is 1 to write Some($label) (option tag 1, then the
  ;; String) or 0 to write None (tag 0), so no empty label is drawn. arrow is
  ;; always None (tag 0): the host draws its default head.
  (func $edge
    (param $out i32)
    (param $from i32) (param $from_len i32)
    (param $to i32) (param $to_len i32)
    (param $labelled i32) (param $label i32) (param $label_len i32)
    (result i32)
    (local $at i32)
    ;; from_key: String.
    (local.set $at (call $string (local.get $out) (local.get $from) (local.get $from_len)))
    ;; to_key: String.
    (local.set $at (call $string (local.get $at) (local.get $to) (local.get $to_len)))
    ;; label: Option<String> — tag 0 (None), or tag 1 (Some) then the String.
    (i32.store8 (local.get $at) (local.get $labelled))
    (local.set $at (i32.add (local.get $at) (i32.const 1)))
    (if (local.get $labelled)
      (then
        (local.set $at (call $string (local.get $at) (local.get $label) (local.get $label_len)))))
    ;; arrow: Option<Arrow> — tag 0 (None).
    (i32.store8 (local.get $at) (i32.const 0))
    (i32.add (local.get $at) (i32.const 1)))

  (func (export "handle") (param i32 i32) (result i64)
    (local $out i32) (local $at i32) (local $answer i32)
    (drop (call $api_version))
    ;; Room for Request::ApplyOps with ten nodes and nine edges.
    (local.set $out (call $alloc (i32.const 2048)))
    ;; Request::ApplyOps — variant tag 6.
    (i32.store8 (local.get $out) (i32.const 6))
    ;; ApplyOpsRequest.ops: Vec<Op> — varint count 19.
    (i32.store8 (i32.add (local.get $out) (i32.const 1)) (i32.const 19))
    (local.set $at (i32.add (local.get $out) (i32.const 2)))
    ;; 1) Op::AddNode (tag 0): Lead at (-80, -260, 160, 48), the top layer — a
    ;;    rounded rectangle (radius 24) with a soft blue fill and a deep blue
    ;;    stroke.
    (i32.store8 (local.get $at) (i32.const 0))
    (local.set $at (call $node (i32.add (local.get $at) (i32.const 1))
      (i32.const 64) (i32.const 4)           ;; key "lead"
      (i32.const 512) (i32.const 9)          ;; text "负责人"
      (f32.const -80) (f32.const -260) (f32.const 160) (f32.const 48)
      (i32.const 1) (f32.const 24)           ;; RoundedRectangle { radius: 24 }
      (f32.const 0.8392157) (f32.const 0.9019608) (f32.const 0.9647059)   ;; fill #d6e6f6
      (f32.const 0.12156863) (f32.const 0.30588236) (f32.const 0.4745098) ;; stroke #1f4e79
      (f32.const 1.5)))
    ;; 2) Op::AddNode (tag 0): Product department at (-375, -160, 150, 48), the
    ;;    middle layer on the left — a rounded rectangle (radius 12) with a
    ;;    soft purple fill and a deep purple stroke.
    (i32.store8 (local.get $at) (i32.const 0))
    (local.set $at (call $node (i32.add (local.get $at) (i32.const 1))
      (i32.const 96) (i32.const 12)          ;; key "dept-product"
      (i32.const 544) (i32.const 9)          ;; text "产品部"
      (f32.const -375) (f32.const -160) (f32.const 150) (f32.const 48)
      (i32.const 1) (f32.const 12)           ;; RoundedRectangle { radius: 12 }
      (f32.const 0.9137255) (f32.const 0.8745098) (f32.const 0.9411765)   ;; fill #e9dff0
      (f32.const 0.35686275) (f32.const 0.22745098) (f32.const 0.5254902) ;; stroke #5b3a86
      (f32.const 1.5)))
    ;; 3) Op::AddNode (tag 0): R&D department at (-75, -160, 150, 48), the
    ;;    middle layer in the centre — a rounded rectangle (radius 12) with a
    ;;    soft green fill and a deep green stroke.
    (i32.store8 (local.get $at) (i32.const 0))
    (local.set $at (call $node (i32.add (local.get $at) (i32.const 1))
      (i32.const 128) (i32.const 7)          ;; key "dept-rd"
      (i32.const 576) (i32.const 9)          ;; text "研发部"
      (f32.const -75) (f32.const -160) (f32.const 150) (f32.const 48)
      (i32.const 1) (f32.const 12)           ;; RoundedRectangle { radius: 12 }
      (f32.const 0.8509804) (f32.const 0.9254902) (f32.const 0.8745098)   ;; fill #d9ecdf
      (f32.const 0.18431373) (f32.const 0.41960785) (f32.const 0.2901961) ;; stroke #2f6b4a
      (f32.const 1.5)))
    ;; 4) Op::AddNode (tag 0): Marketing department at (225, -160, 150, 48),
    ;;    the middle layer on the right — a rounded rectangle (radius 12) with
    ;;    a soft amber fill and a deep amber stroke.
    (i32.store8 (local.get $at) (i32.const 0))
    (local.set $at (call $node (i32.add (local.get $at) (i32.const 1))
      (i32.const 160) (i32.const 11)         ;; key "dept-market"
      (i32.const 608) (i32.const 9)          ;; text "市场部"
      (f32.const 225) (f32.const -160) (f32.const 150) (f32.const 48)
      (i32.const 1) (f32.const 12)           ;; RoundedRectangle { radius: 12 }
      (f32.const 0.9843137) (f32.const 0.90588236) (f32.const 0.7411765)  ;; fill #fbe7bd
      (f32.const 0.5803922) (f32.const 0.3764706) (f32.const 0.05882353)  ;; stroke #94600f
      (f32.const 1.5)))
    ;; 5) Op::AddNode (tag 0): Product manager at (-445, -60, 140, 40), the
    ;;    bottom layer under Product — a pill with a light grey fill and a deep
    ;;    purple stroke, the colour of its department.
    (i32.store8 (local.get $at) (i32.const 0))
    (local.set $at (call $node (i32.add (local.get $at) (i32.const 1))
      (i32.const 192) (i32.const 2)          ;; key "pm"
      (i32.const 640) (i32.const 12)         ;; text "产品经理"
      (f32.const -445) (f32.const -60) (f32.const 140) (f32.const 40)
      (i32.const 4) (f32.const 0)            ;; Pill: tag 4, no payload
      (f32.const 0.95686275) (f32.const 0.9647059) (f32.const 0.972549)   ;; fill #f4f6f8
      (f32.const 0.35686275) (f32.const 0.22745098) (f32.const 0.5254902) ;; stroke #5b3a86
      (f32.const 1.5)))
    ;; 6) Op::AddNode (tag 0): Designer at (-295, -60, 140, 40), the second
    ;;    role under Product — a pill with a light grey fill and a deep purple
    ;;    stroke.
    (i32.store8 (local.get $at) (i32.const 0))
    (local.set $at (call $node (i32.add (local.get $at) (i32.const 1))
      (i32.const 224) (i32.const 8)          ;; key "designer"
      (i32.const 672) (i32.const 9)          ;; text "设计师"
      (f32.const -295) (f32.const -60) (f32.const 140) (f32.const 40)
      (i32.const 4) (f32.const 0)            ;; Pill: tag 4, no payload
      (f32.const 0.95686275) (f32.const 0.9647059) (f32.const 0.972549)   ;; fill #f4f6f8
      (f32.const 0.35686275) (f32.const 0.22745098) (f32.const 0.5254902) ;; stroke #5b3a86
      (f32.const 1.5)))
    ;; 7) Op::AddNode (tag 0): Front-end at (-145, -60, 140, 40), the first
    ;;    role under R&D — a pill with a light grey fill and a deep green
    ;;    stroke, the colour of its department.
    (i32.store8 (local.get $at) (i32.const 0))
    (local.set $at (call $node (i32.add (local.get $at) (i32.const 1))
      (i32.const 256) (i32.const 8)          ;; key "frontend"
      (i32.const 704) (i32.const 6)          ;; text "前端"
      (f32.const -145) (f32.const -60) (f32.const 140) (f32.const 40)
      (i32.const 4) (f32.const 0)            ;; Pill: tag 4, no payload
      (f32.const 0.95686275) (f32.const 0.9647059) (f32.const 0.972549)   ;; fill #f4f6f8
      (f32.const 0.18431373) (f32.const 0.41960785) (f32.const 0.2901961) ;; stroke #2f6b4a
      (f32.const 1.5)))
    ;; 8) Op::AddNode (tag 0): Back-end at (5, -60, 140, 40), the second role
    ;;    under R&D — a pill with a light grey fill and a deep green stroke.
    (i32.store8 (local.get $at) (i32.const 0))
    (local.set $at (call $node (i32.add (local.get $at) (i32.const 1))
      (i32.const 288) (i32.const 7)          ;; key "backend"
      (i32.const 736) (i32.const 6)          ;; text "后端"
      (f32.const 5) (f32.const -60) (f32.const 140) (f32.const 40)
      (i32.const 4) (f32.const 0)            ;; Pill: tag 4, no payload
      (f32.const 0.95686275) (f32.const 0.9647059) (f32.const 0.972549)   ;; fill #f4f6f8
      (f32.const 0.18431373) (f32.const 0.41960785) (f32.const 0.2901961) ;; stroke #2f6b4a
      (f32.const 1.5)))
    ;; 9) Op::AddNode (tag 0): Operations at (155, -60, 140, 40), the first role
    ;;    under Marketing — a pill with a light grey fill and a deep amber
    ;;    stroke, the colour of its department.
    (i32.store8 (local.get $at) (i32.const 0))
    (local.set $at (call $node (i32.add (local.get $at) (i32.const 1))
      (i32.const 320) (i32.const 3)          ;; key "ops"
      (i32.const 768) (i32.const 6)          ;; text "运营"
      (f32.const 155) (f32.const -60) (f32.const 140) (f32.const 40)
      (i32.const 4) (f32.const 0)            ;; Pill: tag 4, no payload
      (f32.const 0.95686275) (f32.const 0.9647059) (f32.const 0.972549)   ;; fill #f4f6f8
      (f32.const 0.5803922) (f32.const 0.3764706) (f32.const 0.05882353)  ;; stroke #94600f
      (f32.const 1.5)))
    ;; 10) Op::AddNode (tag 0): Growth at (305, -60, 140, 40), the second role
    ;;     under Marketing — a pill with a light grey fill and a deep amber
    ;;     stroke.
    (i32.store8 (local.get $at) (i32.const 0))
    (local.set $at (call $node (i32.add (local.get $at) (i32.const 1))
      (i32.const 352) (i32.const 6)          ;; key "growth"
      (i32.const 800) (i32.const 6)          ;; text "推广"
      (f32.const 305) (f32.const -60) (f32.const 140) (f32.const 40)
      (i32.const 4) (f32.const 0)            ;; Pill: tag 4, no payload
      (f32.const 0.95686275) (f32.const 0.9647059) (f32.const 0.972549)   ;; fill #f4f6f8
      (f32.const 0.5803922) (f32.const 0.3764706) (f32.const 0.05882353)  ;; stroke #94600f
      (f32.const 1.5)))
    ;; 11) Op::AddEdge (tag 1): lead → dept-product, no label.
    (i32.store8 (local.get $at) (i32.const 1))
    (local.set $at (call $edge (i32.add (local.get $at) (i32.const 1))
      (i32.const 64) (i32.const 4)           ;; from_key "lead"
      (i32.const 96) (i32.const 12)          ;; to_key "dept-product"
      (i32.const 0) (i32.const 0) (i32.const 0)))  ;; label: None
    ;; 12) Op::AddEdge (tag 1): lead → dept-rd, no label.
    (i32.store8 (local.get $at) (i32.const 1))
    (local.set $at (call $edge (i32.add (local.get $at) (i32.const 1))
      (i32.const 64) (i32.const 4)           ;; from_key "lead"
      (i32.const 128) (i32.const 7)          ;; to_key "dept-rd"
      (i32.const 0) (i32.const 0) (i32.const 0)))  ;; label: None
    ;; 13) Op::AddEdge (tag 1): lead → dept-market, no label.
    (i32.store8 (local.get $at) (i32.const 1))
    (local.set $at (call $edge (i32.add (local.get $at) (i32.const 1))
      (i32.const 64) (i32.const 4)           ;; from_key "lead"
      (i32.const 160) (i32.const 11)         ;; to_key "dept-market"
      (i32.const 0) (i32.const 0) (i32.const 0)))  ;; label: None
    ;; 14) Op::AddEdge (tag 1): dept-product → pm, no label.
    (i32.store8 (local.get $at) (i32.const 1))
    (local.set $at (call $edge (i32.add (local.get $at) (i32.const 1))
      (i32.const 96) (i32.const 12)          ;; from_key "dept-product"
      (i32.const 192) (i32.const 2)          ;; to_key "pm"
      (i32.const 0) (i32.const 0) (i32.const 0)))  ;; label: None
    ;; 15) Op::AddEdge (tag 1): dept-product → designer, no label.
    (i32.store8 (local.get $at) (i32.const 1))
    (local.set $at (call $edge (i32.add (local.get $at) (i32.const 1))
      (i32.const 96) (i32.const 12)          ;; from_key "dept-product"
      (i32.const 224) (i32.const 8)          ;; to_key "designer"
      (i32.const 0) (i32.const 0) (i32.const 0)))  ;; label: None
    ;; 16) Op::AddEdge (tag 1): dept-rd → frontend, no label.
    (i32.store8 (local.get $at) (i32.const 1))
    (local.set $at (call $edge (i32.add (local.get $at) (i32.const 1))
      (i32.const 128) (i32.const 7)          ;; from_key "dept-rd"
      (i32.const 256) (i32.const 8)          ;; to_key "frontend"
      (i32.const 0) (i32.const 0) (i32.const 0)))  ;; label: None
    ;; 17) Op::AddEdge (tag 1): dept-rd → backend, no label.
    (i32.store8 (local.get $at) (i32.const 1))
    (local.set $at (call $edge (i32.add (local.get $at) (i32.const 1))
      (i32.const 128) (i32.const 7)          ;; from_key "dept-rd"
      (i32.const 288) (i32.const 7)          ;; to_key "backend"
      (i32.const 0) (i32.const 0) (i32.const 0)))  ;; label: None
    ;; 18) Op::AddEdge (tag 1): dept-market → ops, no label.
    (i32.store8 (local.get $at) (i32.const 1))
    (local.set $at (call $edge (i32.add (local.get $at) (i32.const 1))
      (i32.const 160) (i32.const 11)         ;; from_key "dept-market"
      (i32.const 320) (i32.const 3)          ;; to_key "ops"
      (i32.const 0) (i32.const 0) (i32.const 0)))  ;; label: None
    ;; 19) Op::AddEdge (tag 1): dept-market → growth, no label.
    (i32.store8 (local.get $at) (i32.const 1))
    (local.set $at (call $edge (i32.add (local.get $at) (i32.const 1))
      (i32.const 160) (i32.const 11)         ;; from_key "dept-market"
      (i32.const 352) (i32.const 6)          ;; to_key "growth"
      (i32.const 0) (i32.const 0) (i32.const 0)))  ;; label: None
    ;; Ask the host to apply the nineteen operations as one batch. The answer
    ;; is ignored: the chart is the point, and the host applies it as one
    ;; undoable step.
    (drop (call $request (local.get $out) (i32.sub (local.get $at) (local.get $out))))
    ;; Answer the call with Pong: Response tag 0, one byte.
    (local.set $answer (call $alloc (i32.const 1)))
    (i32.store8 (local.get $answer) (i32.const 0))
    (i64.or (i64.extend_i32_u (local.get $answer)) (i64.shl (i64.const 1) (i64.const 32))))
)
