;; add-timeline: on a Ping (the app invokes its one command), asks the host
;; through `opmio.request` to add a horizontal timeline starter — one thin
;; axis line with five colour-coded milestone labels alternating above and
;; below it — ignores the answer, and answers the call with a Pong.
;;
;; Only the two imports API 2 allows: `opmio.api_version` and `opmio.request`.
;; It never reads a file or the network.
;;
;; The request is a postcard-encoded `Request::AddNodes`:
;;   Request tag 2 (AddNodes)
;;   AddNodesRequest { nodes: Vec<NewNode> } — varint count, then each node
;;   NewNode { key, text, rect, shape, fill, stroke }
;; A string is a varint byte length then UTF-8 bytes; a float is little-endian
;; f32; an Option is 0 (None) or 1 (Some). A Shape is an option tag, then its
;; variant tag: 1 is RoundedRectangle { radius } and carries an f32, the only
;; variant used here. Color is r, g, b, a and Stroke is color, width.
(module
  (import "opmio" "api_version" (func $api_version (result i32)))
  (import "opmio" "request" (func $request (param i32 i32) (result i64)))

  (memory (export "memory") 2 64)
  (global $heap (mut i32) (i32.const 4096))

  ;; Node keys, one slot each: the axis, then five labels (l1..l5).
  (data (i32.const 64) "axis")
  (data (i32.const 256) "l1")
  (data (i32.const 288) "l2")
  (data (i32.const 320) "l3")
  (data (i32.const 352) "l4")
  (data (i32.const 384) "l5")
  ;; Label texts, one slot each, in key order.
  (data (i32.const 448) "起点")
  (data (i32.const 512) "阶段一")
  (data (i32.const 576) "阶段二")
  (data (i32.const 640) "阶段三")
  (data (i32.const 704) "目标")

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
  ;; variant here.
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

  (func (export "handle") (param i32 i32) (result i64)
    (local $out i32) (local $at i32) (local $answer i32)
    (drop (call $api_version))
    ;; Room for Request::AddNodes with six nodes.
    (local.set $out (call $alloc (i32.const 2048)))
    ;; Request::AddNodes — variant tag 2.
    (i32.store8 (local.get $out) (i32.const 2))
    ;; AddNodesRequest.nodes: Vec<NewNode> — varint count 6.
    (i32.store8 (i32.add (local.get $out) (i32.const 1)) (i32.const 6))
    (local.set $at (i32.add (local.get $out) (i32.const 2)))
    ;; 1) The axis at (-440, -1, 880, 3), no text — a thin line: a rounded
    ;;    rectangle (radius 3) with a grey fill and a darker grey stroke.
    (local.set $at (call $node (local.get $at)
      (i32.const 64) (i32.const 4)           ;; key "axis"
      (i32.const 0) (i32.const 0)            ;; text "" (empty)
      (f32.const -440) (f32.const -1) (f32.const 880) (f32.const 3)
      (i32.const 1) (f32.const 3)            ;; RoundedRectangle { radius: 3 }
      (f32.const 0.7882353) (f32.const 0.827451) (f32.const 0.8745098)    ;; fill #c9d3df
      (f32.const 0.41960785) (f32.const 0.47843137) (f32.const 0.56078434) ;; stroke #6b7a8f
      (f32.const 1)))
    ;; 2) Label "起点" at (-435, -72, 150, 44), above the axis, centred on
    ;;    x = -360 — a rounded rectangle (radius 10) with a light grey fill
    ;;    and a blue stroke, the colour of its milestone.
    (local.set $at (call $node (local.get $at)
      (i32.const 256) (i32.const 2)          ;; key "l1"
      (i32.const 448) (i32.const 6)          ;; text "起点"
      (f32.const -435) (f32.const -72) (f32.const 150) (f32.const 44)
      (i32.const 1) (f32.const 10)           ;; RoundedRectangle { radius: 10 }
      (f32.const 0.95686275) (f32.const 0.9647059) (f32.const 0.972549)    ;; fill #f4f6f8
      (f32.const 0.14509805) (f32.const 0.3882353) (f32.const 0.92156863)  ;; stroke #2563eb
      (f32.const 1.5)))
    ;; 3) Label "阶段一" at (-255, 36, 150, 44), below the axis, centred on
    ;;    x = -180 — a rounded rectangle (radius 10) with a light grey fill
    ;;    and a sky blue stroke.
    (local.set $at (call $node (local.get $at)
      (i32.const 288) (i32.const 2)          ;; key "l2"
      (i32.const 512) (i32.const 9)          ;; text "阶段一"
      (f32.const -255) (f32.const 36) (f32.const 150) (f32.const 44)
      (i32.const 1) (f32.const 10)           ;; RoundedRectangle { radius: 10 }
      (f32.const 0.95686275) (f32.const 0.9647059) (f32.const 0.972549)    ;; fill #f4f6f8
      (f32.const 0.05490196) (f32.const 0.64705884) (f32.const 0.9137255)  ;; stroke #0ea5e9
      (f32.const 1.5)))
    ;; 4) Label "阶段二" at (-75, -72, 150, 44), above the axis, centred on
    ;;    x = 0 — a rounded rectangle (radius 10) with a light grey fill
    ;;    and an emerald stroke.
    (local.set $at (call $node (local.get $at)
      (i32.const 320) (i32.const 2)          ;; key "l3"
      (i32.const 576) (i32.const 9)          ;; text "阶段二"
      (f32.const -75) (f32.const -72) (f32.const 150) (f32.const 44)
      (i32.const 1) (f32.const 10)           ;; RoundedRectangle { radius: 10 }
      (f32.const 0.95686275) (f32.const 0.9647059) (f32.const 0.972549)    ;; fill #f4f6f8
      (f32.const 0.019607844) (f32.const 0.5882353) (f32.const 0.4117647)  ;; stroke #059669
      (f32.const 1.5)))
    ;; 5) Label "阶段三" at (105, 36, 150, 44), below the axis, centred on
    ;;     x = 180 — a rounded rectangle (radius 10) with a light grey fill
    ;;     and a green stroke.
    (local.set $at (call $node (local.get $at)
      (i32.const 352) (i32.const 2)          ;; key "l4"
      (i32.const 640) (i32.const 9)          ;; text "阶段三"
      (f32.const 105) (f32.const 36) (f32.const 150) (f32.const 44)
      (i32.const 1) (f32.const 10)           ;; RoundedRectangle { radius: 10 }
      (f32.const 0.95686275) (f32.const 0.9647059) (f32.const 0.972549)    ;; fill #f4f6f8
      (f32.const 0.08627451) (f32.const 0.6392157) (f32.const 0.2901961)   ;; stroke #16a34a
      (f32.const 1.5)))
    ;; 6) Label "目标" at (285, -72, 150, 44), above the axis, centred on
    ;;     x = 360 — a rounded rectangle (radius 10) with a light grey fill
    ;;     and a lime stroke.
    (local.set $at (call $node (local.get $at)
      (i32.const 384) (i32.const 2)          ;; key "l5"
      (i32.const 704) (i32.const 6)          ;; text "目标"
      (f32.const 285) (f32.const -72) (f32.const 150) (f32.const 44)
      (i32.const 1) (f32.const 10)           ;; RoundedRectangle { radius: 10 }
      (f32.const 0.95686275) (f32.const 0.9647059) (f32.const 0.972549)    ;; fill #f4f6f8
      (f32.const 0.39607844) (f32.const 0.6392157) (f32.const 0.050980393) ;; stroke #65a30d
      (f32.const 1.5)))
    ;; Ask the host to add the six nodes. The answer is ignored: the timeline
    ;; is the point, and the host applies it as one undoable step.
    (drop (call $request (local.get $out) (i32.sub (local.get $at) (local.get $out))))
    ;; Answer the call with Pong: Response tag 0, one byte.
    (local.set $answer (call $alloc (i32.const 1)))
    (i32.store8 (local.get $answer) (i32.const 0))
    (i64.or (i64.extend_i32_u (local.get $answer)) (i64.shl (i64.const 1) (i64.const 32))))
)
