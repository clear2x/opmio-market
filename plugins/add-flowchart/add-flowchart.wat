;; add-flowchart: on a Ping (the app invokes its one command), asks the host
;; through `opmio.request` to add a flowchart starter — a start, a step, a
;; decision, two branches and an end, already joined by six edges — ignores
;; the answer, and answers the call with a Pong.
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
;; variant tag: 1 is RoundedRectangle { radius } and carries an f32, 2 Ellipse
;; and 3 Diamond carry nothing. Color is r, g, b, a and Stroke is color, width.
;; An edge's label is None (0) or Some(String); its arrow is always None, so
;; the host draws its default head.
(module
  (import "opmio" "api_version" (func $api_version (result i32)))
  (import "opmio" "request" (func $request (param i32 i32) (result i64)))

  (memory (export "memory") 2 64)
  (global $heap (mut i32) (i32.const 4096))

  ;; Node keys, one slot each.
  (data (i32.const 64) "start")
  (data (i32.const 96) "step")
  (data (i32.const 128) "decide")
  (data (i32.const 160) "plan-a")
  (data (i32.const 192) "plan-b")
  (data (i32.const 224) "end")
  ;; Node texts, one slot each.
  (data (i32.const 256) "开始")
  (data (i32.const 320) "第一步")
  (data (i32.const 384) "满足条件?")
  (data (i32.const 448) "执行方案 A")
  (data (i32.const 512) "执行方案 B")
  (data (i32.const 576) "结束")
  ;; The two branch labels.
  (data (i32.const 640) "是")
  (data (i32.const 704) "否")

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
  ;; variant here that has one; Ellipse (2) and Diamond (3) are the tag alone.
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
    ;; Room for Request::ApplyOps with six nodes and six edges.
    (local.set $out (call $alloc (i32.const 2048)))
    ;; Request::ApplyOps — variant tag 6.
    (i32.store8 (local.get $out) (i32.const 6))
    ;; ApplyOpsRequest.ops: Vec<Op> — varint count 12.
    (i32.store8 (i32.add (local.get $out) (i32.const 1)) (i32.const 12))
    (local.set $at (i32.add (local.get $out) (i32.const 2)))
    ;; 1) Op::AddNode (tag 0): Start at (-60, -300, 120, 48) — an ellipse with
    ;;    a soft green fill and a deep green stroke.
    (i32.store8 (local.get $at) (i32.const 0))
    (local.set $at (call $node (i32.add (local.get $at) (i32.const 1))
      (i32.const 64) (i32.const 5)           ;; key "start"
      (i32.const 256) (i32.const 6)          ;; text "开始"
      (f32.const -60) (f32.const -300) (f32.const 120) (f32.const 48)
      (i32.const 2) (f32.const 0)            ;; Ellipse: tag 2, no payload
      (f32.const 0.8509804) (f32.const 0.9254902) (f32.const 0.8745098)   ;; fill #d9ecdf
      (f32.const 0.18431373) (f32.const 0.41960785) (f32.const 0.2901961) ;; stroke #2f6b4a
      (f32.const 1.5)))
    ;; 2) Op::AddNode (tag 0): Step at (-90, -220, 180, 56) — a rounded
    ;;    rectangle (radius 12) with a soft blue fill and a deep blue stroke.
    (i32.store8 (local.get $at) (i32.const 0))
    (local.set $at (call $node (i32.add (local.get $at) (i32.const 1))
      (i32.const 96) (i32.const 4)           ;; key "step"
      (i32.const 320) (i32.const 9)          ;; text "第一步"
      (f32.const -90) (f32.const -220) (f32.const 180) (f32.const 56)
      (i32.const 1) (f32.const 12)           ;; RoundedRectangle { radius: 12 }
      (f32.const 0.8392157) (f32.const 0.9019608) (f32.const 0.9647059)   ;; fill #d6e6f6
      (f32.const 0.12156863) (f32.const 0.30588236) (f32.const 0.4745098) ;; stroke #1f4e79
      (f32.const 1.5)))
    ;; 3) Op::AddNode (tag 0): Decision at (-110, -130, 220, 110) — a diamond
    ;;    with a soft amber fill and a deep amber stroke.
    (i32.store8 (local.get $at) (i32.const 0))
    (local.set $at (call $node (i32.add (local.get $at) (i32.const 1))
      (i32.const 128) (i32.const 6)          ;; key "decide"
      (i32.const 384) (i32.const 13)         ;; text "满足条件?"
      (f32.const -110) (f32.const -130) (f32.const 220) (f32.const 110)
      (i32.const 3) (f32.const 0)            ;; Diamond: tag 3, no payload
      (f32.const 0.9843137) (f32.const 0.90588236) (f32.const 0.7411765)  ;; fill #fbe7bd
      (f32.const 0.5803922) (f32.const 0.3764706) (f32.const 0.05882353)  ;; stroke #94600f
      (f32.const 1.5)))
    ;; 4) Op::AddNode (tag 0): Plan A at (-330, 30, 170, 56), the left branch —
    ;;    a rounded rectangle (radius 12) with a soft purple fill and a deep
    ;;    purple stroke.
    (i32.store8 (local.get $at) (i32.const 0))
    (local.set $at (call $node (i32.add (local.get $at) (i32.const 1))
      (i32.const 160) (i32.const 6)          ;; key "plan-a"
      (i32.const 448) (i32.const 14)         ;; text "执行方案 A"
      (f32.const -330) (f32.const 30) (f32.const 170) (f32.const 56)
      (i32.const 1) (f32.const 12)           ;; RoundedRectangle { radius: 12 }
      (f32.const 0.9137255) (f32.const 0.8745098) (f32.const 0.9411765)   ;; fill #e9dff0
      (f32.const 0.35686275) (f32.const 0.22745098) (f32.const 0.5254902) ;; stroke #5b3a86
      (f32.const 1.5)))
    ;; 5) Op::AddNode (tag 0): Plan B at (160, 30, 170, 56), the right branch —
    ;;    a rounded rectangle (radius 12) with a soft orange fill and a deep
    ;;    orange stroke.
    (i32.store8 (local.get $at) (i32.const 0))
    (local.set $at (call $node (i32.add (local.get $at) (i32.const 1))
      (i32.const 192) (i32.const 6)          ;; key "plan-b"
      (i32.const 512) (i32.const 14)         ;; text "执行方案 B"
      (f32.const 160) (f32.const 30) (f32.const 170) (f32.const 56)
      (i32.const 1) (f32.const 12)           ;; RoundedRectangle { radius: 12 }
      (f32.const 0.99215686) (f32.const 0.89411765) (f32.const 0.8392157)  ;; fill #fde4d6
      (f32.const 0.6313726) (f32.const 0.2784314) (f32.const 0.10980392)  ;; stroke #a1471c
      (f32.const 1.5)))
    ;; 6) Op::AddNode (tag 0): End at (-60, 140, 120, 48) — an ellipse with a
    ;;    soft green fill and a deep green stroke, like the start.
    (i32.store8 (local.get $at) (i32.const 0))
    (local.set $at (call $node (i32.add (local.get $at) (i32.const 1))
      (i32.const 224) (i32.const 3)          ;; key "end"
      (i32.const 576) (i32.const 6)          ;; text "结束"
      (f32.const -60) (f32.const 140) (f32.const 120) (f32.const 48)
      (i32.const 2) (f32.const 0)            ;; Ellipse: tag 2, no payload
      (f32.const 0.8509804) (f32.const 0.9254902) (f32.const 0.8745098)   ;; fill #d9ecdf
      (f32.const 0.18431373) (f32.const 0.41960785) (f32.const 0.2901961) ;; stroke #2f6b4a
      (f32.const 1.5)))
    ;; 7) Op::AddEdge (tag 1): start → step, no label.
    (i32.store8 (local.get $at) (i32.const 1))
    (local.set $at (call $edge (i32.add (local.get $at) (i32.const 1))
      (i32.const 64) (i32.const 5)           ;; from_key "start"
      (i32.const 96) (i32.const 4)           ;; to_key "step"
      (i32.const 0) (i32.const 0) (i32.const 0)))  ;; label: None
    ;; 8) Op::AddEdge (tag 1): step → decide, no label.
    (i32.store8 (local.get $at) (i32.const 1))
    (local.set $at (call $edge (i32.add (local.get $at) (i32.const 1))
      (i32.const 96) (i32.const 4)           ;; from_key "step"
      (i32.const 128) (i32.const 6)          ;; to_key "decide"
      (i32.const 0) (i32.const 0) (i32.const 0)))  ;; label: None
    ;; 9) Op::AddEdge (tag 1): decide → plan-a, labelled "是" (yes).
    (i32.store8 (local.get $at) (i32.const 1))
    (local.set $at (call $edge (i32.add (local.get $at) (i32.const 1))
      (i32.const 128) (i32.const 6)          ;; from_key "decide"
      (i32.const 160) (i32.const 6)          ;; to_key "plan-a"
      (i32.const 1) (i32.const 640) (i32.const 3))) ;; label: Some("是")
    ;; 10) Op::AddEdge (tag 1): decide → plan-b, labelled "否" (no).
    (i32.store8 (local.get $at) (i32.const 1))
    (local.set $at (call $edge (i32.add (local.get $at) (i32.const 1))
      (i32.const 128) (i32.const 6)          ;; from_key "decide"
      (i32.const 192) (i32.const 6)          ;; to_key "plan-b"
      (i32.const 1) (i32.const 704) (i32.const 3))) ;; label: Some("否")
    ;; 11) Op::AddEdge (tag 1): plan-a → end, no label.
    (i32.store8 (local.get $at) (i32.const 1))
    (local.set $at (call $edge (i32.add (local.get $at) (i32.const 1))
      (i32.const 160) (i32.const 6)          ;; from_key "plan-a"
      (i32.const 224) (i32.const 3)          ;; to_key "end"
      (i32.const 0) (i32.const 0) (i32.const 0)))  ;; label: None
    ;; 12) Op::AddEdge (tag 1): plan-b → end, no label.
    (i32.store8 (local.get $at) (i32.const 1))
    (local.set $at (call $edge (i32.add (local.get $at) (i32.const 1))
      (i32.const 192) (i32.const 6)          ;; from_key "plan-b"
      (i32.const 224) (i32.const 3)          ;; to_key "end"
      (i32.const 0) (i32.const 0) (i32.const 0)))  ;; label: None
    ;; Ask the host to apply the twelve operations as one batch. The answer is
    ;; ignored: the flowchart is the point, and the host applies it as one
    ;; undoable step.
    (drop (call $request (local.get $out) (i32.sub (local.get $at) (local.get $out))))
    ;; Answer the call with Pong: Response tag 0, one byte.
    (local.set $answer (call $alloc (i32.const 1)))
    (i32.store8 (local.get $answer) (i32.const 0))
    (i64.or (i64.extend_i32_u (local.get $answer)) (i64.shl (i64.const 1) (i64.const 32))))
)
