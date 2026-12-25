;; add-kanban: on a Ping (the app invokes its one command), asks the host
;; through `opmio.request` to add a three-column kanban (todo / doing / done),
;; ignores the answer, and answers the call with a Pong.
;;
;; Only the two imports API 2 allows: `opmio.api_version` and `opmio.request`.
;; It never reads a file or the network.
;;
;; The request is a postcard-encoded `Request::AddNodes`:
;;   Request tag 2 (AddNodes)
;;   AddNodesRequest { nodes: Vec<NewNode> } — varint count, then each node
;;   NewNode { key, text, rect, shape, fill, stroke }
;; A string is a varint byte length then UTF-8 bytes; a float is little-endian
;; f32; an Option is 0 (None) or 1 (Some). Shape variant 1 is
;; RoundedRectangle { radius }; Color is r, g, b, a and Stroke is color, width.
(module
  (import "opmio" "api_version" (func $api_version (result i32)))
  (import "opmio" "request" (func $request (param i32 i32) (result i64)))

  (memory (export "memory") 2 64)
  (global $heap (mut i32) (i32.const 4096))

  ;; Node keys, one slot each: three headers, then three cards.
  (data (i32.const 64) "todo-h")
  (data (i32.const 96) "doing-h")
  (data (i32.const 128) "done-h")
  (data (i32.const 160) "todo-b")
  (data (i32.const 192) "doing-b")
  (data (i32.const 224) "done-b")
  ;; Header labels and body texts, one slot each.
  (data (i32.const 256) "待办")
  (data (i32.const 320) "进行中")
  (data (i32.const 384) "已完成")
  (data (i32.const 448) "写下要做的事")
  (data (i32.const 512) "正在做的事")
  (data (i32.const 576) "已经完成的事")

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
  ;; where the next one goes. Every node here is a RoundedRectangle with an
  ;; opaque fill and a stroke, so shape, fill and stroke are all Some.
  (func $node
    (param $out i32)
    (param $key i32) (param $key_len i32)
    (param $text i32) (param $text_len i32)
    (param $x f32) (param $y f32) (param $w f32) (param $h f32)
    (param $radius f32)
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
    ;; shape: Some(RoundedRectangle { radius }) — option tag 1, Shape tag 1, radius.
    (i32.store8 (local.get $at) (i32.const 1))
    (local.set $at (i32.add (local.get $at) (i32.const 1)))
    (i32.store8 (local.get $at) (i32.const 1))
    (local.set $at (i32.add (local.get $at) (i32.const 1)))
    (local.set $at (call $float (local.get $at) (local.get $radius)))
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
    ;; 1) Todo header at (-330, -190, 210, 44): soft blue fill, deep blue stroke.
    (local.set $at (call $node (local.get $at)
      (i32.const 64) (i32.const 6)          ;; key "todo-h"
      (i32.const 256) (i32.const 6)         ;; text "待办"
      (f32.const -330) (f32.const -190) (f32.const 210) (f32.const 44)
      (f32.const 22)
      (f32.const 0.8392157) (f32.const 0.9019608) (f32.const 0.9647059)   ;; fill #d6e6f6
      (f32.const 0.12156863) (f32.const 0.30588236) (f32.const 0.4745098) ;; stroke #1f4e79
      (f32.const 1.5)))
    ;; 2) Doing header at (-100, -190, 210, 44): soft amber fill, deep amber stroke.
    (local.set $at (call $node (local.get $at)
      (i32.const 96) (i32.const 7)          ;; key "doing-h"
      (i32.const 320) (i32.const 9)         ;; text "进行中"
      (f32.const -100) (f32.const -190) (f32.const 210) (f32.const 44)
      (f32.const 22)
      (f32.const 0.9843137) (f32.const 0.90588236) (f32.const 0.7411765)  ;; fill #fbe7bd
      (f32.const 0.5803922) (f32.const 0.3764706) (f32.const 0.05882353)  ;; stroke #94600f
      (f32.const 1.5)))
    ;; 3) Done header at (130, -190, 210, 44): soft green fill, deep green stroke.
    (local.set $at (call $node (local.get $at)
      (i32.const 128) (i32.const 6)         ;; key "done-h"
      (i32.const 384) (i32.const 9)         ;; text "已完成"
      (f32.const 130) (f32.const -190) (f32.const 210) (f32.const 44)
      (f32.const 22)
      (f32.const 0.8509804) (f32.const 0.9254902) (f32.const 0.8745098)   ;; fill #d9ecdf
      (f32.const 0.18431373) (f32.const 0.41960785) (f32.const 0.2901961) ;; stroke #2f6b4a
      (f32.const 1.5)))
    ;; 4) Todo card below the first header: very light blue tint, matching stroke.
    (local.set $at (call $node (local.get $at)
      (i32.const 160) (i32.const 6)         ;; key "todo-b"
      (i32.const 448) (i32.const 18)        ;; text "写下要做的事"
      (f32.const -330) (f32.const -134) (f32.const 210) (f32.const 300)
      (f32.const 14)
      (f32.const 0.93333334) (f32.const 0.9607843) (f32.const 0.9882353)  ;; fill #eef5fc
      (f32.const 0.12156863) (f32.const 0.30588236) (f32.const 0.4745098) ;; stroke #1f4e79
      (f32.const 1.5)))
    ;; 5) Doing card below the second header: very light amber tint, matching stroke.
    (local.set $at (call $node (local.get $at)
      (i32.const 192) (i32.const 7)         ;; key "doing-b"
      (i32.const 512) (i32.const 15)        ;; text "正在做的事"
      (f32.const -100) (f32.const -134) (f32.const 210) (f32.const 300)
      (f32.const 14)
      (f32.const 0.99215686) (f32.const 0.9607843) (f32.const 0.89411765) ;; fill #fdf5e4
      (f32.const 0.5803922) (f32.const 0.3764706) (f32.const 0.05882353)  ;; stroke #94600f
      (f32.const 1.5)))
    ;; 6) Done card below the third header: very light green tint, matching stroke.
    (local.set $at (call $node (local.get $at)
      (i32.const 224) (i32.const 6)         ;; key "done-b"
      (i32.const 576) (i32.const 18)        ;; text "已经完成的事"
      (f32.const 130) (f32.const -134) (f32.const 210) (f32.const 300)
      (f32.const 14)
      (f32.const 0.93333334) (f32.const 0.96862745) (f32.const 0.94509804) ;; fill #eef7f1
      (f32.const 0.18431373) (f32.const 0.41960785) (f32.const 0.2901961)  ;; stroke #2f6b4a
      (f32.const 1.5)))
    ;; Ask the host to add the six nodes. The answer is ignored: the board is
    ;; the point, and the host applies it as one undoable step.
    (drop (call $request (local.get $out) (i32.sub (local.get $at) (local.get $out))))
    ;; Answer the call with Pong: Response tag 0, one byte.
    (local.set $answer (call $alloc (i32.const 1)))
    (i32.store8 (local.get $answer) (i32.const 0))
    (i64.or (i64.extend_i32_u (local.get $answer)) (i64.shl (i64.const 1) (i64.const 32))))
)
