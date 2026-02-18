#version 300 es
precision highp float;

in vec3 vNormal;

uniform sampler2D uMatcap;

out vec4 fragColor;

void main() {
    vec3 normal = normalize(vNormal);
    vec2 matcapUV = normal.xy * 0.5 + 0.5;
    vec3 color = texture(uMatcap, matcapUV).rgb;
    fragColor = vec4(color, 1.0);
}
