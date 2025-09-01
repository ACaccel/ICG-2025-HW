// common variables
var gl;
var shaderProgram;

var mvMatrix = mat4.create();
var pMatrix  = mat4.create();
var shearMatrix = mat4.create();

var angle = 180;
var lastTime = 0;
var lightColor = [1.0, 1.0, 0.0];
var lightPosition  = [50, 40, 30];
var lightPosition2 = [-30, -20, -25];
var lightPosition3 = [0, 60, 10]; 

var object = {
    Easter: {
        translation: { x: 0.0, y: 0.0, z: 0.0 },
        rotation: { x: 180, y: 180, z: 180 },
        scaling: 0.2,
        shear: 90,
        clip: -2,
        model: "./model/Easter.json"
    },
    Mig27: {
        translation: { x: 0.0, y: 0.0, z: 0.0 },
        rotation: { x: 180, y: 180, z: 180 },
        scaling: 0.2,
        shear: 90,
        clip: -2,
        model: "./model/Mig27.json"
    },
    Car_road: {
        translation: { x: 0.0, y: 0.0, z: 0.0 },
        rotation: { x: 180, y: 180, z: 180 },
        scaling: 0.2,
        shear: 90,
        clip: -2,
        model: "./model/Car_road.json"
    }
}

var params;

function initParams() {
    params = {
        translation: {
            x: document.getElementById('translate-x'),
            y: document.getElementById('translate-y'),
            z: document.getElementById('translate-z'),
        },
        rotation: {
            x: document.getElementById('rotate-x'),
            y: document.getElementById('rotate-y'),
            z: document.getElementById('rotate-z'),
        },
        scaling: document.getElementById('scale'),
        shear: document.getElementById('shear'),
        clip: document.getElementById('clip'),
        light1: {
            x: document.getElementById('light1-x'),
            y: document.getElementById('light1-y'),
            z: document.getElementById('light1-z'),
        },
        light2: {
            x: document.getElementById('light2-x'),
            y: document.getElementById('light2-y'),
            z: document.getElementById('light2-z'),
        },
        light3: {
            x: document.getElementById('light3-x'),
            y: document.getElementById('light3-y'),
            z: document.getElementById('light3-z'),
        }
    }
}

function initGL(canvas) {
    try {
        gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
        gl.viewportWidth  = canvas.width;
        gl.viewportHeight = canvas.height;
    } 
    catch (e) {
        console.log(e);
    }

    if (!gl) {
        alert("Could not initialise WebGL.");
    }

    if (!gl.getExtension('OES_standard_derivatives')) {
        throw 'extension not support';
    }
}

function getShader(gl, id) {
    var shaderScript = document.getElementById(id);
    if (!shaderScript) {
        return null;
    }

    var shaderSource = "";
    var k = shaderScript.firstChild;
    while (k) {
        if (k.nodeType == 3) {
            shaderSource += k.textContent;
        }

        k = k.nextSibling;
    }

    var shader;
    if (shaderScript.type == "fragment") {
        shader = gl.createShader(gl.FRAGMENT_SHADER);
    } 
    else if (shaderScript.type == "vertex") {
        shader = gl.createShader(gl.VERTEX_SHADER);
    } 
    else {
        return null;
    }

    gl.shaderSource(shader, shaderSource);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        alert(gl.getShaderInfoLog(shader));
        return null;
    }

    return shader;
}

function initShaders(shadingType) {
    var fragmentShader;
    var vertexShader;
    if (shadingType == "flat") {
        fragmentShader = getShader(gl, "flatFragmentShader");
        vertexShader   = getShader(gl, "flatVertexShader");
    } else if (shadingType == "gouraud") {
        fragmentShader = getShader(gl, "gouraudFragmentShader");
        vertexShader   = getShader(gl, "gouraudVertexShader");
    } else if (shadingType == "phong") {
        fragmentShader = getShader(gl, "phongFragmentShader");
        vertexShader   = getShader(gl, "phongVertexShader");
    } else if (shadingType == "toon") {
        fragmentShader = getShader(gl, "toonFragmentShader");
        vertexShader   = getShader(gl, "toonVertexShader");
    } else {
        console.log("Invalid shading type", shadingType);
    }

    shaderProgram = gl.createProgram();
    gl.attachShader(shaderProgram, vertexShader);
    gl.attachShader(shaderProgram, fragmentShader);
    gl.linkProgram(shaderProgram);

    if (!gl.getProgramParameter(shaderProgram, gl.LINK_STATUS)) {
        alert("Could not initialise shaders");
    }

    gl.useProgram(shaderProgram);

    // attribute
    shaderProgram.vertexPositionAttribute = gl.getAttribLocation(shaderProgram, "aVertexPosition");
    gl.enableVertexAttribArray(shaderProgram.vertexPositionAttribute);
    shaderProgram.vertexFrontColorAttribute = gl.getAttribLocation(shaderProgram, "aFrontColor");
    gl.enableVertexAttribArray(shaderProgram.vertexFrontColorAttribute);
    shaderProgram.vertexNormalAttribute = gl.getAttribLocation(shaderProgram, "aVertexNormal");
    gl.enableVertexAttribArray(shaderProgram.vertexNormalAttribute);

    // uniform
    shaderProgram.pMatrixUniform  = gl.getUniformLocation(shaderProgram, "uPMatrix");
    shaderProgram.mvMatrixUniform = gl.getUniformLocation(shaderProgram, "uMVMatrix");
    shaderProgram.lightColorUniform = gl.getUniformLocation(shaderProgram, "ulightColor");
    shaderProgram.lightPositionUniform = gl.getUniformLocation(shaderProgram, "ulightPosition");
    shaderProgram.lightPositionUniform2 = gl.getUniformLocation(shaderProgram, "ulightPosition2");
    shaderProgram.lightPositionUniform3 = gl.getUniformLocation(shaderProgram, "ulightPosition3");
    shaderProgram.clipUniform = gl.getUniformLocation(shaderProgram, "uClip_x");
    return shaderProgram;
}

function setMatrixUniforms(shaderProgram) {
    gl.uniformMatrix4fv(shaderProgram.pMatrixUniform, false, pMatrix);
    gl.uniformMatrix4fv(shaderProgram.mvMatrixUniform, false, mvMatrix);
    gl.uniform3fv(shaderProgram.lightColorUniform, lightColor);
    gl.uniform3fv(shaderProgram.lightPositionUniform, lightPosition);
    gl.uniform3fv(shaderProgram.lightPositionUniform2, lightPosition2);
    gl.uniform3fv(shaderProgram.lightPositionUniform3, lightPosition3);
    gl.uniform1f(shaderProgram.clipUniform, document.getElementById('clip').value);
}

function degToRad(degrees) {
    return degrees * Math.PI / 180;
}

function handleLoadedTeapot(teapotData, model) {
    let vertexPositionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexPositionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(teapotData.vertexPositions), gl.STATIC_DRAW);
    vertexPositionBuffer.itemSize = 3;
    vertexPositionBuffer.numItems = teapotData.vertexPositions.length / 3;

    let vertexNormalBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexNormalBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(teapotData.vertexNormals), gl.STATIC_DRAW);
    vertexNormalBuffer.itemSize = 3;
    vertexNormalBuffer.numItems = teapotData.vertexNormals.length / 3;

    let vertexFrontColorBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexFrontColorBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(teapotData.vertexFrontcolors), gl.STATIC_DRAW);
    vertexFrontColorBuffer.itemSize = 3;
    vertexFrontColorBuffer.numItems = teapotData.vertexFrontcolors.length / 3;
    
    object[model].vertexPositionBuffer   = vertexPositionBuffer;
    object[model].vertexNormalBuffer     = vertexNormalBuffer;
    object[model].vertexFrontColorBuffer = vertexFrontColorBuffer;
}

function loadModel() {
    Object.keys(object).forEach(function (model) {
        var request = new XMLHttpRequest();
        request.open("GET", object[model].model, true);
        request.onreadystatechange = function () {
            if (request.readyState == 4) {
                handleLoadedTeapot(JSON.parse(request.responseText), model);
            }
        }
        request.send();
    });
}

function bufferSetup(shaderProgram, model) {
    let vertexPositionBuffer   = object[model].vertexPositionBuffer;
    let vertexNormalBuffer     = object[model].vertexNormalBuffer;
    let vertexFrontColorBuffer = object[model].vertexFrontColorBuffer;
    if (vertexPositionBuffer == null || 
        vertexNormalBuffer == null || 
        vertexFrontColorBuffer == null) {
        
        return;
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, vertexPositionBuffer);
    gl.vertexAttribPointer(shaderProgram.vertexPositionAttribute, 
                           vertexPositionBuffer.itemSize, 
                           gl.FLOAT, 
                           false, 
                           0, 
                           0);

    // Setup front color data
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexFrontColorBuffer);
    gl.vertexAttribPointer(shaderProgram.vertexFrontColorAttribute, 
                           vertexFrontColorBuffer.itemSize, 
                           gl.FLOAT, 
                           false, 
                           0, 
                           0);

    // Setup vertex normal
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexNormalBuffer);
    gl.vertexAttribPointer(shaderProgram.vertexNormalAttribute, 
                           vertexNormalBuffer.itemSize, 
                           gl.FLOAT, 
                           false, 
                           0, 
                           0);
}

function drawScene() {
    gl.viewport(0, 0, gl.viewportWidth, gl.viewportHeight);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // parse input values
    var selected_object = document.querySelector('input[name="object"]:checked').value;
    var shadingType = document.querySelector('input[name="shading"]:checked').value;

    // update params of selected object
    if (document.getElementById('apply-setting').checked) {
        updateParams(selected_object, shadingType);
    }

    let i = -1;
    Object.keys(object).forEach(function (model) {
        // Setup Shading Program
        shaderProgram = initShaders(object[model].shadingType);

        // Setup Projection Matrix
        mat4.perspective(30, gl.viewportWidth / gl.viewportHeight, 0.1, 100.0, pMatrix);

        // Setup Model-View Matrix
        mat4.identity(mvMatrix);
        mat4.identity(shearMatrix);
        mat4.translate(mvMatrix, [i, 0, -5]);
        mat4.translate(mvMatrix, [
            parseFloat(object[model].translation.x), 
            parseFloat(object[model].translation.y), 
            parseFloat(object[model].translation.z)
        ]); 
        mat4.rotate(mvMatrix, degToRad(angle), [0, 1, 0]);
        mat4.rotateX(mvMatrix, degToRad(object[model].rotation.x));
        mat4.rotateY(mvMatrix, degToRad(object[model].rotation.y));
        mat4.rotateZ(mvMatrix, degToRad(object[model].rotation.z));
        mat4.scale(mvMatrix, [
            parseFloat(object[model].scaling), 
            parseFloat(object[model].scaling), 
            parseFloat(object[model].scaling)
        ]);
        shearMatrix[4] = 1 / Math.tan(degToRad(object[model].shear));
        mat4.multiply(mvMatrix, shearMatrix, mvMatrix);
        
        // Reference the buffer from the object
        var vertexPositionBuffer = object[model].vertexPositionBuffer;

        setMatrixUniforms(shaderProgram);
        bufferSetup(shaderProgram, model);

        gl.drawArrays(gl.TRIANGLES, 0, vertexPositionBuffer.numItems);
        i++;
    });
}

function initModel() {
    Object.keys(object).forEach(function (model) {
        updateParams(model, 'flat');
    });
}

function updateParams(model, shadingType) {
    object[model].translation = {
        x: params['translation']['x'].value,
        y: params['translation']['y'].value,
        z: params['translation']['z'].value,
    }
    object[model].rotation = {
        x: params['rotation']['x'].value,
        y: params['rotation']['y'].value,
        z: params['rotation']['z'].value,
    }
    object[model].scaling = params['scaling'].value;
    object[model].shear = params['shear'].value;
    object[model].clip = params['clip'].value;
    object[model].shadingType = shadingType;
    lightPosition = [
        params['light1']['x'].value,
        params['light1']['y'].value,
        params['light1']['z'].value
    ];
    lightPosition2 = [
        params['light2']['x'].value,
        params['light2']['y'].value,
        params['light2']['z'].value
    ];
    lightPosition3 = [
        params['light3']['x'].value,
        params['light3']['y'].value,
        params['light3']['z'].value
    ];
}

function animate() {
    var timeNow = new Date().getTime();
    if (lastTime != 0) {
        var elapsed = timeNow - lastTime;
        angle += 0.06 * elapsed;
    }
    
    lastTime = timeNow;
}

function tick() {
    requestAnimFrame(tick);
    drawScene();
    animate();
} 

function webGLStart() {
    var canvas = document.getElementById("ICG-canvas");
    initShaderSource();
    initGL(canvas);
    initParams();
    loadModel();
    initModel();

    gl.clearColor(0.1, 0.2, 0.2, 0.8);
    gl.enable(gl.DEPTH_TEST);

    tick();
}