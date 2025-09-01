const toonFragmentShader = `
    precision mediump float;
    
    uniform vec3 ulightColor;
    uniform float uClip_x;

    varying vec3 light;
    varying vec3 normal;
    varying vec3 vFrontColor;
    varying vec3 mvVertex;

    void main(){
        float angle;
        vec3 color;
        vec3 N = normalize(normal);
        angle = dot(light,N);

        if (angle < 0.02){
            color = ulightColor * vFrontColor * 0.1;
        }
        else if (angle < 0.1){
            color = ulightColor * vFrontColor * 0.5;
        }
        else if (angle < 0.6){
            color = ulightColor * vFrontColor * 0.7;
        }
        else if (angle < 0.9){
            color = ulightColor * vFrontColor * 0.9;
        }
        else{
            color = ulightColor * vFrontColor * 1.0;
        }

        if (mvVertex.x < uClip_x) {
            discard;
        }

        gl_FragColor = vec4(color, 1.0);
    }
`

const toonVertexShader = `
    attribute vec3 aVertexPosition;
    attribute vec3 aFrontColor;
    attribute vec3 aVertexNormal;

    uniform mat4 uMVMatrix;
    uniform mat4 uPMatrix;
    uniform vec3 ulightPosition;

    varying vec3 light;
    varying vec3 normal;
    varying vec3 vFrontColor;
    varying vec3 mvVertex;

    void main() {
        mvVertex = (uMVMatrix * vec4(aVertexPosition, 1.0)).xyz;
        light = normalize(ulightPosition - mvVertex);
        
        mat3 normalMatrix = mat3(uMVMatrix);
        normal = normalMatrix * aVertexNormal;    
        vFrontColor = aFrontColor;
        gl_Position = uPMatrix * uMVMatrix * vec4(aVertexPosition, 1.0);
    }
`